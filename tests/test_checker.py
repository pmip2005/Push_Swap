"""Check the bonus checker: OK / KO / Error, and compare with checker_linux."""
from pathlib import Path
import random
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
CHECKER = ROOT / 'checker'
PUSH_SWAP = ROOT / 'push_swap'
OFFICIAL = ROOT / 'checker_linux'
OPS = ['sa', 'sb', 'ss', 'pa', 'pb', 'ra', 'rb', 'rr', 'rra', 'rrb', 'rrr']


def run(binary, args, stdin=''):
    result = subprocess.run([str(binary), *args], input=stdin,
                            capture_output=True, text=True, timeout=10)
    return result.returncode, result.stdout, result.stderr


def expect(args, stdin, out, err, code):
    got = run(CHECKER, args, stdin)
    if got != (code, out, err):
        raise RuntimeError(f'{args!r} {stdin!r}: expected {(code, out, err)!r}, '
                           f'got {got!r}')


def main():
    count = 0
    print('\n  CHECKER (BONUS) TESTS\n')
    fixed = [
        ([], '', '', '', 0),
        (['3', '2', '1', '0'], 'rra\npb\nsa\nrra\npa\n', 'OK\n', '', 0),
        (['3', '2', '1', '0'], 'sa\nrra\npb\n', 'KO\n', '', 0),
        (['1', '2', '3'], '', 'OK\n', '', 0),
        (['2', '1'], '', 'KO\n', '', 0),
        (['2 1'], 'sa\n', 'OK\n', '', 0),
        (['1', '2'], 'pb\n', 'KO\n', '', 0),
        (['3', '2', 'one', '0'], '', '', 'Error\n', 1),
        (['', '1'], '', '', 'Error\n', 1),
        (['1', '1'], '', '', 'Error\n', 1),
        (['2147483648'], '', '', 'Error\n', 1),
        (['1', '2'], 'foo\n', '', 'Error\n', 1),
        (['1', '2'], ' sa\n', '', 'Error\n', 1),
        (['1', '2'], 'sa \n', '', 'Error\n', 1),
        (['1', '2'], 'rrrr\n', '', 'Error\n', 1),
        (['1', '2'], '\n', '', 'Error\n', 1),
        (['1', '2'], 'sa\nsa', '', 'Error\n', 1),
        (['1', '2'], 'SA\n', '', 'Error\n', 1),
    ]
    for args, stdin, out, err, code in fixed:
        expect(args, stdin, out, err, code)
        count += 1
    print(f'  [PASS] {len(fixed)} fixed cases: OK, KO and Error')

    rng = random.Random(4242)
    for strategy in ([], ['--simple'], ['--medium'], ['--complex']):
        for size in (1, 2, 3, 5, 10, 100, 500):
            values = list(map(str, rng.sample(range(-10**6, 10**6), size)))
            _, ops, _ = run(PUSH_SWAP, [*strategy, *values])
            expect(values, ops, 'OK\n', '', 0)
            if size >= 2:
                expect(values, ops + 'sa\n', 'KO\n', '', 0)
            count += 1
    print('  [PASS] push_swap output gives OK (and KO after one extra sa)')

    if OFFICIAL.exists():
        for _ in range(300):
            values = list(map(str, rng.sample(range(100), rng.randint(1, 8))))
            ops = ''.join(rng.choice(OPS) + '\n'
                          for _ in range(rng.randint(0, 25)))
            if run(CHECKER, values, ops) != run(OFFICIAL, values, ops):
                raise RuntimeError(f'Differs from checker_linux: {values} {ops!r}')
            count += 1
        print('  [PASS] 300 random cases give the same result as checker_linux')
    print(f'\n  All {count} checker cases passed.\n')
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (RuntimeError, subprocess.TimeoutExpired) as error:
        print(f'[FAIL] {error}', file=sys.stderr)
        sys.exit(1)
