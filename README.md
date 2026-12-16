*This project has been created as part of the 42 curriculum by ppoco, debento.*

# push_swap

## Description

`push_swap` receives a list of integers and prints, on standard output, a
sequence of Push_swap instructions (`sa sb ss pa pb ra rb rr rra rrb rrr`)
that sorts them in ascending order in stack **a**, using an auxiliary stack
**b**, with as few instructions as possible.

The binary embeds four strategies, selectable at runtime:

| Flag | Strategy | Class (in Push_swap operations) |
|---|---|---|
| `--simple` | Insertion sort (keeps the longest sorted subsequence) | O(n²) |
| `--medium` | Chunk sort | O(n√n) |
| `--complex` | 3-way quick sort over 4 locations | O(n log n) |
| `--adaptive` (default) | Chooses one of the above from the measured disorder | see below |

## Instructions

```sh
make            # builds ./push_swap (cc -Wall -Wextra -Werror)
make bonus      # builds ./checker (bonus)
make clean      # removes the object files
make fclean     # also removes the binaries
make re         # rebuilds from scratch
```

Usage:

```sh
./push_swap 2 1 3 6 5 8                 # adaptive strategy (default)
./push_swap --complex "4 67 3 87 23"    # numbers may also be quoted together
ARG="4 67 3 87 23"; ./push_swap $ARG | ./checker_linux $ARG
./push_swap --bench --medium $ARG > /dev/null   # only the metrics (stderr)
```

* Flags (`--simple`, `--medium`, `--complex`, `--adaptive`, `--bench`) must
  come before the numbers, in any order, each at most once.
* With no arguments the program prints nothing.
* On invalid input (not an integer, outside the `int` range, duplicates,
  empty argument, unknown or repeated flag) it prints `Error` on stderr and
  exits with status 1.
* `--bench` prints to stderr, after sorting: the disorder (%, two decimals),
  the strategy name and its complexity class, the total number of operations
  and the count of each operation.

Bonus — our own `checker`:

```sh
ARG="4 67 3 87 23"; ./push_swap $ARG | ./checker $ARG    # prints OK
printf 'sa\n' | ./checker 2 1 3                          # prints OK
printf 'sa\n' | ./checker 1 2 3                          # prints KO
```

* It reads the numbers like `push_swap`, then the operations from stdin, one
  per line, and does them without printing them.
* It prints `OK` if a is sorted and b is empty, else `KO`.
* Invalid numbers, or a line that is not exactly one of the 11 operations
  followed by `\n`, print `Error` on stderr (status 1).
* It uses the same stack and parsing files as `push_swap`; its own code is in
  `checker_bonus.c`, `read_op_bonus.c` and `apply_op_bonus.c`. Lines are read
  with `read`, one byte at a time, so no `get_next_line` is needed.

## Algorithms

All algorithms first replace each value by its **rank** (0 = smallest), so
they only deal with the numbers 0..n-1. Inputs of up to 3 elements are always
solved directly with at most 2 operations (`sort_small`).

### Output optimisation (all strategies)

Instructions are not printed immediately: they are stored in a buffer and
written at the end. When an instruction is recorded it is compared with the
previous one:

* if it undoes it (`pa`/`pb`, `ra`/`rra`, `sa`/`sa`, ...) both are removed;
* if they act on different stacks and can be combined (`ra`+`rb`, `rra`+`rrb`,
  `sa`+`sb`) they become one (`rr`, `rrr`, `ss`).

Both rewrites leave the stacks in exactly the same state, so the output stays
correct and only gets shorter. This never increases the number of operations,
so it does not change any complexity class.

### Simple — insertion sort adaptation, O(n²)

1. Find the **longest increasing subsequence** (LIS) of a, from top to
   bottom (classic O(n²) dynamic programming, no moves). Those elements are
   already in the right order, so they stay in a.
2. Go through a once: `pb` the others, `ra` the kept ones.
3. While b is not empty, insert into a the element of b that is **cheapest**
   to place: cost = rotations of a to prepare its place + rotations of b to
   bring it to the top (rotations in the same direction are done together
   with `rr`/`rrr`). a always stays sorted "in a circle".
4. Rotate a until the smallest is on top.

With 5 elements or fewer it uses minimum extraction instead (bring the
minimum to the top, `pb`, sort the last 3, `pa` back).

* Time: each insertion costs at most n rotations and there are at most n
  insertions → **O(n²)**.
* With low disorder the LIS contains almost every element, so only a few are
  moved: ~2 100 operations for 500 numbers with disorder 0.13 (minimum
  extraction needed ~9 500 there).

### Medium — chunk sort with a sliding window, O(n√n)

1. Push everything from a to b with a sliding window of ranks
   (width w ≈ 1.5·√n, tuned by measurement on 100 and 500 numbers).
   `pushed` counts the elements already in b. Looking at the top of a:
   * rank ≤ pushed → `pb` + `rb` (small: goes to the bottom of b);
   * rank ≤ pushed + w → `pb` (inside the window: stays on top of b);
   * otherwise → `ra` (too early, it will come back later).

   This leaves b almost sorted, with the largest ranks near its top.
2. Pull back the largest rank of b each time, through the shorter rotation.
   If the second largest is clearly closer, it is pulled first and the two are
   fixed with one `sa`.

* Time: every full turn of a (≤ n `ra`) pushes at least w elements, so there
  are at most n/w = O(√n) turns: O(n√n) rotations. In b the largest rank is
  always within O(w) = O(√n) positions of the top or bottom, so pulling all n
  back costs O(n√n). Total **O(n√n)**.

### Complex — 3-way quick sort over 4 locations, O(n log n)

A *chunk* is a block of consecutive ranks that is at the top or the bottom of
a or b (4 locations). To sort a chunk, two pivots (the ranks at 1/3 and 2/3 of
the block) split it into three parts that go to the three other locations:
the largest part goes to a, the smallest to b. Each element moves with at most
3 operations (`rra/rrb` if it is at a bottom, `pa/pb` if it changes stack,
`ra/rb` if it goes to a bottom). Then the three parts are sorted recursively,
largest first, so each one ends up on top of the previous one in a. A block
of 1 or 2 elements is simply moved to the top of a (plus one `sa` if needed).

* Time: each recursion level moves every element at most once (≤ 3
  operations); the block size is divided by 3 at each level, so there are
  ⌈log₃ n⌉ levels: at most about 3n·log₃ n operations → **O(n log n)**.

### Adaptive — disorder-based choice

Before any move, the disorder is measured as
`mistakes / total_pairs`, where a mistake is a pair (i < j) with a[i] > a[j]
(computed exactly with integers, O(n²) comparisons, no moves).

| Disorder | Regime | Method used |
|---|---|---|
| < 0.2 | low | Simple (insertion sort) — O(n²) |
| 0.2 ≤ d < 0.5 | medium | Chunk sort — O(n√n) |
| ≥ 0.5 | high | 3-way quick sort — O(n log n) |

Rationale for the thresholds (the values required by the subject):

* **Low disorder (< 0.2):** most elements are already in place. The insertion
  sort keeps them where they are and only moves the few that are not, so its
  real cost is far below its n² bound.
* **Medium disorder:** the input has partial structure; the sliding window
  takes advantage of it (elements already near their place are pushed without
  extra rotations), and for ~100 elements it needs fewer operations than the
  quick sort.
* **High disorder (≥ 0.5):** the input is essentially random or reversed; the
  O(n log n) quick sort scales best.

Before choosing the regime, the adaptive mode solves two trivial shapes
directly, in O(n) operations (which fits every regime):

* **sorted but rotated** (e.g. `4 5 6 1 2 3`): just rotate until the smallest
  is on top;
* **strictly decreasing**: `rra` + `pb` for each element (the smallest goes
  to b first), then `pa` everything back — about 3n operations.

With 5 elements or fewer the adaptive mode always uses the small-case sort,
whose cost is bounded by a constant.

### Space

Each element is one node of a doubly linked list (O(n)). The instruction
buffer holds the generated instructions (O(number of operations)). The quick
sort recursion depth is O(log n).

### Measured results

Random inputs (1000 for the default mode), every output verified by replaying
it:

| Size | Average | Max | "Excellent" target |
|---|---:|---:|---:|
| 100 | 569 | 633 | 700 |
| 500 | 4364 | 4744 | 5500 |

Other input shapes (default mode):

| Input | 100 numbers | 500 numbers |
|---|---:|---:|
| Reversed | 295 | 1495 |
| Sorted but rotated | ≤ 50 | ≤ 250 |
| Low disorder (d ≈ 0.13) | ~240 | ~2 100 |
| Medium disorder (d ≈ 0.44) | ~520 | ~4 470 |

## Tests we already used

Every command below was run on this version of the project and gave the
result shown. Run them from the project folder after `make && make bonus`
(the loops need `bash`, `shuf` and `python3`).

List of the tests:

1. Build, norm and allowed functions
2. Errors and edge cases
3. Every strategy gives a correct result
4. Every permutation of 3 and 5 numbers
5. Move count limits
6. Special input shapes
7. `--bench`
8. Bonus `checker`
9. Sanitizers (AddressSanitizer + UndefinedBehaviorSanitizer)
10. Automated test suites

Each block can be copied and pasted into a terminal as it is.
The comment at the end of a line (`# ...`) is the expected result.

### 1. Build, norm and allowed functions

```sh
make && make bonus      # compiles with -Wall -Wextra -Werror, no warnings
make && make bonus      # second time: "Nothing to be done" (no relink)
norminette *.c *.h      # every file: OK!
nm -u push_swap         # only exit, free, malloc, write
nm -u checker           # only exit, free, malloc, read, write
```

### 2. Errors and edge cases

```sh
./push_swap 1 2 a          # Error (not a number)
./push_swap 1 2 2          # Error (duplicate)
./push_swap 2147483648     # Error (above INT_MAX)
./push_swap -2147483649    # Error (below INT_MIN)
./push_swap +              # Error (sign without digits)
./push_swap ""             # Error (empty argument)
./push_swap --foo 1 2      # Error (unknown flag)
./push_swap 1 --simple 2   # Error (flags must come first)
./push_swap                # prints nothing
./push_swap 1 2 3          # prints nothing (already sorted)
./push_swap "3 1 2"        # ra (numbers in one string also work)
```

`Error` is written to stderr.

### 3. Every strategy gives a correct result

```sh
for s in --simple --medium --complex --adaptive; do
  for n in 3 5 100 500; do
    ARG=$(shuf -i 0-9999 -n $n | tr '\n' ' ')
    echo "$s $n: $(./push_swap $s $ARG | ./checker $ARG)"
  done
done
```

Result: `OK` for all 16 lines.

### 4. Every permutation of 3 and 5 numbers

```sh
python3 -c 'import itertools;[print(*p) for k in (3,5) for p in itertools.permutations(range(k))]' |
while read -r ARG; do ./push_swap $ARG | ./checker $ARG; done | sort | uniq -c
```

Result: `126 OK` (6 + 120 permutations). The most moves for 5 numbers is
10, and for 3 numbers it is 2.

### 5. Move count limits

```sh
for n in 100 500; do
  for s in --simple --medium --complex --adaptive; do
    printf '%-11s n=%s max=' $s $n
    for i in $(seq 20); do
      ARG=$(shuf -i 0-9999 -n $n | tr '\n' ' ')
      ./push_swap $s $ARG | wc -l
    done | sort -n | tail -1
  done
done
```

Worst result over the runs (lower is better):

| Strategy | 100 numbers | 500 numbers |
|---|---:|---:|
| `--simple` | 641 | 5667 |
| `--medium` | 565 | 4735 |
| `--complex` | 635 | 4225 |
| `--adaptive` (default) | 633 | 4744 |

The default mode stays under 700 and 5500. `--simple` is O(n²) and can go
over 5500 for 500 numbers, which is expected.

### 6. Special input shapes

```sh
./push_swap $(seq 100 -1 1) | wc -l           # reversed: 295
./push_swap $(seq 51 100) $(seq 1 50) | wc -l # rotated: 50
./push_swap $(seq 1 100) | wc -l              # sorted: 0
```

### 7. `--bench`

```sh
./push_swap --bench $(shuf -i 0-9999 -n 100) 2>&1 >/dev/null
```

It prints the disorder, the strategy used, the total and the count of every
operation, on stderr only. The output on stdout stays the same.

### 8. Bonus `checker`

```sh
printf 'sa\n' | ./checker 2 1 3     # OK
printf 'sa\n' | ./checker 1 2 3     # KO
printf 'pb\n' | ./checker 1 2 3     # KO (B is not empty)
printf '' | ./checker 1 2 3         # OK
printf 'xx\n' | ./checker 2 1 3     # Error (unknown operation)
printf 'sa' | ./checker 2 1 3       # Error (no \n at the end)
printf 'sa \n' | ./checker 2 1 3    # Error (extra space)
./checker 1 1 < /dev/null           # Error (duplicate)
./checker < /dev/null               # prints nothing
```

### 9. Sanitizers (AddressSanitizer + UndefinedBehaviorSanitizer)

```sh
make fclean
make all bonus CFLAGS="-Wall -Wextra -Werror -g -fsanitize=address,undefined"
# run the commands of sections 2, 3, 4 and 8 again
make fclean && make all bonus   # back to the normal build
```

Result: no sanitizer report, same results as before.

### 10. Automated test suites

Besides the commands above, two Python suites (kept outside the submitted
folder) were run on this version:

* **CLI suite**: 1009 cases (errors, flags, every permutation up to 5, random
  sizes for every strategy, each output replayed). All passed.
* **Checker suite**: 46 cases (valid and invalid operations, `OK`/`KO`,
  errors, comparison with `push_swap`). All passed.

## Resources

* Donald Knuth, *The Art of Computer Programming, Vol. 3: Sorting and
  Searching* — complexity of comparison sorts.
* Cormen, Leiserson, Rivest, Stein, *Introduction to Algorithms* — quick sort,
  partitioning and recursion analysis.
* [Big-O notation](https://en.wikipedia.org/wiki/Big_O_notation) and
  [inversions (disorder metric)](https://en.wikipedia.org/wiki/Inversion_(discrete_mathematics)).
* 42 Norm (norminette) documentation.

### Use of AI

An AI assistant (Claude) was used to:

* help reorganise the sources into one folder with a single header and
  norm-compliant comments;
* draft this README.

Every change was reviewed, tested (automated tests, sanitizers, valgrind and
the official `checker_linux`) and is understood and explainable by both authors.

## Contributions

* **ppoco** — parsing and validation, stack structure, small-case sorts,
  chunk sort, first version of the strategy selection and of `--bench`.
* **debento** — operations, quick sort, instruction buffer, adaptive
  strategy and `--bench` final version, project restructuring and tests.
