"""Check the actual executable's arguments, output streams and moves."""
import itertools
import argparse
from pathlib import Path
import random
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]

BINARY = ROOT / 'push_swap'
STRATEGIES = [(), ('--simple',), ('--medium',), ('--complex',), ('--adaptive',)]


def replay(values, instructions):
    a, b = list(values), []
    for instruction in instructions:
        if instruction in ('sa', 'sb', 'ss'):
            for stack in ([a] if instruction == 'sa' else
                          [b] if instruction == 'sb' else [a, b]):
                if len(stack) >= 2:
                    stack[0], stack[1] = stack[1], stack[0]
        elif instruction in ('pa', 'pb'):
            source, destination = (b, a) if instruction == 'pa' else (a, b)
            if source:
                destination.insert(0, source.pop(0))
        elif instruction in ('ra', 'rb', 'rr', 'rra', 'rrb', 'rrr'):
            stacks = ([a] if instruction in ('ra', 'rra') else
                      [b] if instruction in ('rb', 'rrb') else [a, b])
            for stack in stacks:
                if len(stack) >= 2:
                    if instruction in ('rra', 'rrb', 'rrr'):
                        stack.insert(0, stack.pop())
                    else:
                        stack.append(stack.pop(0))
        else:
            raise RuntimeError(f'Unknown instruction: {instruction!r}')
    if a != sorted(values) or b:
        raise RuntimeError(f'Instruction replay failed: A={a}, B={b}')


def run(arguments):
    return subprocess.run([str(BINARY), *arguments],
                          capture_output=True, text=True, timeout=5)


def valid(arguments, values):
    result = run(arguments)
    if result.returncode or result.stderr:
        raise RuntimeError(f'{arguments!r}: unexpected failure {result.stderr!r}')
    if result.stdout and not result.stdout.endswith('\n'):
        raise RuntimeError('Missing newline in instruction output')
    moves = result.stdout.splitlines()
    replay(values, moves)
    if values == sorted(values) and moves:
        raise RuntimeError('Sorted input should produce no output')
    return len(moves)


def trivial_shape(values):
    """Sorted-but-rotated or strictly decreasing: adaptive shortcuts these."""
    start = min(range(len(values)), key=values.__getitem__)
    rotated = values[start:] + values[:start]
    return rotated == sorted(values) or values == sorted(values, reverse=True)


def inversion_case(size, mistakes):
    """Construct an input with an exact inversion count for dispatch tests."""
    remaining = list(range(size))
    values = []
    while remaining:
        index = min(mistakes, len(remaining) - 1)
        values.append(remaining.pop(index))
        mistakes -= index
    return values


def main():
    count = 0
    print('\n  PUSH_SWAP / COMMAND-LINE TESTS\n', flush=True)
    for strategy in STRATEGIES:
        for size in range(2, 6):
            for values in itertools.permutations(range(1, size + 1)):
                values = list(values)
                valid([*strategy, *map(str, values)], values)
                count += 1
        print(f'  [PASS] {strategy[0] if strategy else "default":12} '
              'all 152 permutations of 2-5 values', flush=True)
    cases = [([], []), (['0'], [0]), (['3 1 2'], [3, 1, 2]),
             ([' 3\t1 ', '+2'], [3, 1, 2]),
             (['2147483647 -2147483648 0'], [2147483647, -2147483648, 0]),
             (['10 9 8 7 6 5 4 3 2 1'], list(range(10, 0, -1)))]
    for strategy in STRATEGIES:
        for arguments, values in cases:
            valid([*strategy, *arguments], values)
            count += 1
    print('  [PASS] Empty, single, quoted, mixed and boundary input')
    bad = [[''], ['   '], ['+'], ['-'], ['1x'], ['2147483648'],
           ['-2147483649'], ['1', '1'], ['0', '-0'], ['+1', '01'],
           ['3 2', '2'], ['3 2', 'bad'], ['- 12'], ['1', ''],
           ['1', '\t'], ['999999999999999999999999999999']]
    bad += [['--unknown', '1'], ['--complex', '--medium', '2', '1'],
            ['1', '--simple'], ['--'], ['1\x7f']]
    for strategy in STRATEGIES:
        for arguments in bad:
            result = run([*strategy, *arguments])
            if result.returncode != 1 or result.stdout or result.stderr != 'Error\n':
                raise RuntimeError(f'{strategy!r} {arguments!r}: expected exit 1, '
                                   'empty stdout, Error on stderr; got '
                                   f'{result.returncode}, {result.stdout!r}, '
                                   f'{result.stderr!r}')
            count += 1
    print('  [PASS] Invalid input and duplicates: exact error output and exit status')

    # --bench: metrics only on stderr, in any flag order, counts must match.
    names = {'': 'Adaptive', '--simple': 'Simple', '--medium': 'Medium',
             '--complex': 'Complex', '--adaptive': 'Adaptive'}
    values = [4, 67, 3, 87, 23, 1, 9, 55, 12, 40]
    args = list(map(str, values))
    for strategy in STRATEGIES:
        for order in ([*strategy, '--bench'], ['--bench', *strategy]):
            result = run([*order, *args])
            plain = run([*strategy, *args])
            if result.returncode or result.stdout != plain.stdout:
                raise RuntimeError(f'{order!r}: --bench changed stdout')
            replay(values, result.stdout.splitlines())
            err = result.stderr
            name = names[strategy[0] if strategy else '']
            moves = len(result.stdout.splitlines())
            if (not err.startswith('[bench] disorder: ')
                    or f'[bench] strategy: {name} / O(' not in err
                    or f'[bench] total_ops: {moves}\n' not in err):
                raise RuntimeError(f'{order!r}: bad bench output {err!r}')
            count += 1
    result = run(['--bench', '3', '1', '2'])
    if '[bench] disorder: 66.67%' not in result.stderr:
        raise RuntimeError(f'Bad disorder percentage {result.stderr!r}')
    for arguments in (['--bench', '--bench', '1'], ['--bench', '1', '--bench']):
        if run(arguments).stderr != 'Error\n':
            raise RuntimeError(f'{arguments!r}: expected Error')
    print('  [PASS] --bench output on stderr, any flag order')

    # Check both sides of the adaptive thresholds: 20% and 50% of 45 pairs.
    for mistakes in (0, 1, 8, 9, 22, 23, 45):
        values = inversion_case(10, mistakes)
        actual = sum(x > y for i, x in enumerate(values) for y in values[i + 1:])
        if actual != mistakes:
            raise RuntimeError('Invalid adaptive test input')
        selected = ('--simple' if mistakes * 5 < 45 else
                    '--medium' if mistakes * 2 < 45 else '--complex')
        args = list(map(str, values))
        expected = run([selected, *args])
        for strategy in ((), ('--adaptive',)):
            moves = valid([*strategy, *args], values)
            result = run([*strategy, *args])
            if trivial_shape(values):
                if moves > len(expected.stdout.splitlines()):
                    raise RuntimeError(f'Shape shortcut worse at {mistakes}/45')
            elif result.stdout != expected.stdout:
                raise RuntimeError(f'Wrong adaptive strategy at {mistakes}/45 inversions')
            count += 1
    print('  [PASS] Adaptive dispatch at and around both disorder thresholds', flush=True)

    print('\n  Large inputs: replay verified; min / average / max moves')
    for size in (100, 500):
        rng = random.Random(42000 + size)
        ordered = list(range(size))
        nearly = ordered.copy()
        nearly[0], nearly[1] = nearly[1], nearly[0]
        zigzag = ordered[::2] + ordered[1::2][::-1]
        samples = [ordered, ordered[::-1], nearly, zigzag]
        samples += [rng.sample(range(-2147483648, 2147483648), size)
                    for _ in range(5)]
        for strategy in STRATEGIES:
            moves = [valid([*strategy, *map(str, values)], values) for values in samples]
            count += len(samples)
            print(f'  [PASS] n={size:3} {strategy[0] if strategy else "default":12} '
                  f'{min(moves):5} / {sum(moves)/len(moves):8.1f} / {max(moves):5}',
                  flush=True)
    print(f'\n  All {count} CLI cases passed.\n')
    return 0


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--binary', default='push_swap',
                        help='Executable path relative to the project root')
    BINARY = (ROOT / parser.parse_args().binary).resolve()
    try:
        sys.exit(main())
    except (RuntimeError, subprocess.TimeoutExpired) as error:
        print(f'[FAIL] {error}', file=sys.stderr)
        sys.exit(1)
