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
| `--simple` | Minimum extraction (selection sort) | O(n²) |
| `--medium` | Chunk sort | O(n√n) |
| `--complex` | 3-way quick sort over 4 locations | O(n log n) |
| `--adaptive` (default) | Chooses one of the above from the measured disorder | see below |

## Instructions

```sh
make            # builds ./push_swap (cc -Wall -Wextra -Werror)
make clean      # removes the object files
make fclean     # also removes the binary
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

Tests (not part of the evaluated submission):

```sh
make test            # 1000+ command-line cases, every instruction replayed
make test-sanitize   # the same with AddressSanitizer + UBSan
```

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

### Simple — minimum extraction, O(n²)

While a is not sorted and has more than 3 elements: bring the minimum of a to
the top through the shorter direction (`ra` or `rra`) and `pb` it. Sort the
last 3, then `pa` everything back.

* Time: each extraction costs at most n/2 rotations + 1 push, for n elements,
  plus n `pa`: at most n²/2 + 2n operations → **O(n²)**.
* It stops as soon as a is sorted, so nearly sorted input is cheap.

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
| < 0.2 | low | Simple (minimum extraction) — O(n²) |
| 0.2 ≤ d < 0.5 | medium | Chunk sort — O(n√n) |
| ≥ 0.5 | high | 3-way quick sort — O(n log n) |

Rationale for the thresholds (the values required by the subject):

* **Low disorder (< 0.2):** most elements are already in place. Minimum
  extraction stops as soon as the rest of a is sorted, and the minimum is
  usually near the top, so the real cost is far below its n² bound.
* **Medium disorder:** the input has partial structure; the sliding window
  takes advantage of it (elements already near their place are pushed without
  extra rotations), and for ~100 elements it needs fewer operations than the
  quick sort.
* **High disorder (≥ 0.5):** the input is essentially random or reversed; the
  O(n log n) quick sort scales best.

With 5 elements or fewer the adaptive mode always uses the small-case sort,
whose cost is bounded by a constant.

### Space

Each element is one node of a doubly linked list (O(n)). The instruction
buffer holds the generated instructions (O(number of operations)). The quick
sort recursion depth is O(log n).

### Measured results

Random inputs (1000 for the default mode, 300 for the others), every output
verified by replaying it:

| Size | Strategy | Average | Max |
|---|---|---:|---:|
| 100 | adaptive (default) | 569 | 633 |
| 100 | medium | 533 | 582 |
| 100 | complex | 611 | 633 |
| 500 | adaptive (default) | 4364 | 4744 |
| 500 | medium | 4571 | 4784 |
| 500 | complex | 4186 | 4228 |

All below the "excellent" targets (700 and 5500).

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

* review the project against the subject (norm errors, forbidden functions,
  wrong `--bench` labels, adaptive thresholds);
* help reorganise the sources into one folder with a single header and
  norm-compliant comments;
* prototype and measure the 3-way quick sort and the instruction buffer
  before they were written in C;
* draft this README.

Every change was reviewed, tested (`make test`, sanitizers, valgrind and the
official `checker_linux`) and is understood and explainable by both authors.

## Contributions

* **ppoco** — parsing and validation, stack structure, small-case sorts,
  chunk sort, first version of the strategy selection and of `--bench`.
* **debento** — operations, quick sort, instruction buffer, adaptive
  strategy and `--bench` final version, project restructuring and tests.
