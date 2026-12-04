/*
 * catalog_en.js - English text of the catalog. applyCatalogLang() puts
 * the text of the current language into CATALOG and GROUPS.
 */
'use strict';

const GROUPS_EN = {
	main: 'Main program and flags',
	parse: 'Reading the numbers (parsing)',
	stack: 'Stacks: doubly linked list',
	ops: 'The 11 operations',
	buffer: 'Operations buffer and output',
	disorder: 'Disorder and strategy choice',
	tools: 'Common tools',
	small: 'Small cases and easy shapes',
	simple: 'Simple: insertion with LIS, O(n²)',
	medium: 'Medium: chunk sort, O(n√n)',
	complex: 'Complex: 3-way quick sort, O(n log n)',
	bench: '--bench: the metrics',
	bonus: 'Bonus: the checker'
};

const A_B_EN = 'Format: numbers of A | numbers of B (the first number is the top).';
const A_B_OPS_EN = A_B_EN + ' Optional: | operations already in the buffer (e.g. "| pb") to see the buffer cancel or merge.';

const CATALOG_EN = {
	main: {
		help: 'The arguments as in the shell (quotes join several numbers in one argument).',
		tech: 'Starts the t_ps struct (two stacks, stats, strategy and operations buffer) with {0}. Then calls, in order: read_flags → parse_arguments → measure_disorder → sort_stack → flush_ops → print_bench (with --bench) → free_all. Parsing errors write "Error\\n" to fd 2 and return 1; without arguments it returns 0 and writes nothing.',
		hard: 'The ORDER matters: the disorder is measured BEFORE any operation (the subject asks for it) and the operations are only written at the end (flush_ops), after the buffer optimized them. Passing &argc and &argv to read_flags lets that function "consume" the flags, so main keeps only the numbers.'
	},
	read_flags: {
		help: 'Arguments as in the shell.',
		tech: 'Gets int *argc and char ***argv (pointers) so it can change them: each accepted flag does (*argc)-- and (*argv)++, so the array starts at the next argument. strategy_value turns the text into a t_strategy or -1. has_strategy blocks a second strategy; !ps->bench blocks a second --bench.',
		hard: 'char ***argv is a pointer to main\'s argv. (*argv)[1] is the first argument after the program name. (*argv)++ moves the start of the array one place, so the next argv[1] is the next argument. Repeated or unknown flags are NOT an error here: they are left to the parsing, which does not accept them as numbers and writes "Error".'
	},
	same_word: {
		help: 'Format: word 1 | word 2.',
		tech: 'Moves both pointers while *left is not \\0 and the characters are equal. At the end it compares the current characters: they are equal only if both are \\0 (end of both words).',
		hard: 'Comparing up to the end of one word is not enough: "--bench" and "--benchX" differ only at the end. So the return compares *left == *right after the loop: it is true only when both end together.'
	},
	strategy_value: {
		help: 'One argument.',
		tech: 'Four calls to same_word with the four strategy flags. Returns the t_strategy value (ADAPTIVE=0, SIMPLE=1, MEDIUM=2, COMPLEX=3) or -1.',
		hard: 'Returns int (not t_strategy) so it can use -1 as "not a strategy". The caller casts (t_strategy)value only after checking value >= 0.'
	},
	parse_arguments: {
		help: 'The arguments (without flags) as in the shell.',
		tech: 'Goes through argv[1..argc-1] and calls append_argument for each one. On error it frees A (stack_clear) and returns 0. Without arguments it returns 1 with A empty (main writes nothing).',
		hard: 'return (stack_clear(a), 0); uses the comma operator: stack_clear runs and the value of the expression is 0. It fits in one line (25-line rule of the norm).'
	},
	append_argument: {
		help: 'One argument (it can hold several numbers). Optional: numbers already in A | argument. Use \\t or \\n for tabs and line breaks.',
		tech: 'split_whitespace splits the text by whitespace into a NULL-terminated array of strings. An empty array (argument "" or only spaces) is an error. Each token goes to append_token. At the end free_tokens frees the array in every case.',
		hard: 'Every exit path frees the tokens (no leaks): that is why the three exits use return (free_tokens(tokens), X);.'
	},
	append_token: {
		help: 'Format: numbers already in A | new token.',
		tech: 'parse_int checks and converts; stack_contains finds duplicates; node_new creates the node; stack_push_bottom adds it to the BOTTOM of A, so the first argument stays on top.',
		hard: 'Checking duplicates with stack_contains costs O(n) per number, O(n²) in total. For 500 numbers that is ~125 000 comparisons: instant, and much simpler to defend than a hash table.'
	},
	parse_int: {
		help: 'One token.',
		tech: 'Handles the optional sign, chooses the limit (INT_MAX = 2147483647 for positives, 2147483648 for negatives) and calls parse_magnitude. Only writes to *value if everything is valid.',
		hard: 'The negative limit is 1 bigger (INT_MIN = -2147483648). -(long long)INT_MIN casts BEFORE negating: negating INT_MIN as an int would overflow (undefined behaviour).'
	},
	parse_magnitude: {
		help: 'Format: digits | limit.',
		tech: 'acc = acc * 10 + digit for each digit. Before multiplying it tests acc > (limit - digit) / 10: if true, acc * 10 + digit > limit.',
		hard: 'The test runs BEFORE the arithmetic, so even a 50-digit number never overflows: with long long and an int limit we never go past it. Integer division rounds (limit - digit) / 10 down and the inequality stays exact.'
	},
	split_whitespace: {
		help: 'A text. Use \\t \\n \\v \\f \\r for the special spaces.',
		tech: 'Makes a copy of the text where each character with code 9 to 13 (\\t \\n \\v \\f \\r) becomes \' \'; calls ft_split(copy, \' \') and frees the copy.',
		hard: 'Working on a COPY avoids changing the system argv. Normalizing the separators lets us use an ft_split that only splits by ONE character.'
	},
	free_tokens: {
		help: 'Tokens separated by spaces.',
		tech: 'Frees each string up to the final NULL and then the array of pointers. free_tokens(NULL) is safe.',
		hard: 'The order matters: freeing the array first would lose the pointers to the strings (leak) or read freed memory.'
	},
	ft_split: {
		help: 'A text (the separator is the space).',
		tech: 'allocate_words counts the words and reserves words + 1 pointers. The loop uses word_len to measure each word and ft_substr to copy it. Ends with words[count] = NULL.',
		hard: 'i += len + (s[i + len] == c): skips the word and, if there is one, ONE separator. (s[i + len] == c) is 1 or 0. If a malloc fails halfway, free_words frees only the count words already created.'
	},
	allocate_words: {
		help: 'A text (the separator is the space).',
		tech: 'A word starts at i if s[i] != c and (i == 0 or s[i - 1] == c). Returns malloc(sizeof(char *) * (words + 1)).',
		hard: 'The +1 is the place of the final NULL, which tells the user of the array where it ends (like the \\0 of a string).'
	},
	word_len: {
		help: 'Format: text | start position.',
		tech: 'Counts while s[i + len] is not \\0 and not the separator.',
		hard: 'If i points to a separator it returns 0: ft_split uses this to skip repeated separators.'
	},
	free_words: {
		help: 'Format: words | how many were already created.',
		tech: 'Frees the first count words and the array. Only used when a malloc fails in the middle of ft_split.',
		hard: 'It cannot look for the final NULL because it was not written yet: that is why it gets count.'
	},
	ft_strlen: {
		help: 'A text.',
		tech: 'Counts characters up to \\0. Returns size_t (a size is never negative).',
		hard: 'C strings do not store their size: you must walk the whole string, O(n).'
	},
	ft_substr: {
		help: 'Format: text | start | length.',
		tech: 'Fixes len if start is past the end or if it asks for more than there is, reserves len + 1 bytes, copies and ends with \\0.',
		hard: 'start past the end returns an empty string (not NULL): so the caller does not mistake it for a malloc error.'
	},
	stack_init: {
		help: 'No input: it starts with memory garbage.',
		tech: 'top = NULL, bottom = NULL, size = 0.',
		hard: 'Local variables in C start with garbage. Without this, the first push would read a random top and the program would crash.'
	},
	stack_push: {
		help: 'Format: stack | value of the new node. Shows every above/below pointer.',
		tech: 'node->below = top; node->above = NULL; if there was a top, top->above = node, else bottom = node; top = node; size++.',
		hard: 'In a DOUBLY linked list each link exists in both directions: you must update node->below AND top->above. The empty stack is a special case: the new node is top and bottom at the same time. All O(1).'
	},
	stack_pop: {
		help: 'Format: numbers of the stack.',
		tech: 'Saves the top, top = top->below, unlinks the new top (above = NULL) or, if now empty, bottom = NULL; size--; clears the pointers of the removed node.',
		hard: 'Clearing popped->above/below stops the removed node from pointing to the old stack: if it were put in another stack without this, it could create cycles.'
	},
	stack_send: {
		help: 'Format: source | destination.',
		tech: 'stack_pop from the source + stack_push to the destination. It is the base of pa and pb.',
		hard: 'If the source is empty, stack_pop returns NULL and the function does nothing (no push of NULL).'
	},
	stack_swap: {
		help: 'Format: numbers of the stack.',
		tech: 'pop → first, pop → second, push(first), push(second): second ends on top.',
		hard: 'Using pop/push is safer than swapping 6 pointers by hand (easy to get wrong). It costs a bit more but is still O(1).'
	},
	stack_push_bottom: {
		help: 'Format: stack | value of the new node.',
		tech: 'node->below = NULL; node->above = bottom; if there was a bottom, bottom->below = node, else top = node; bottom = node; size++.',
		hard: 'The parsing uses it to keep the order of the arguments: "./push_swap 3 1 2" gives A = 3 (top), 1, 2 (bottom).'
	},
	stack_pop_bottom: {
		help: 'Format: numbers of the stack.',
		tech: 'Mirror of stack_pop, using bottom and above.',
		hard: 'THIS is why the list is doubly linked: without the above pointer, finding the new bottom would need a walk through the whole list (O(n)) on every rra.'
	},
	stack_rotate: {
		help: 'Format: numbers of the stack.',
		tech: 'stack_push_bottom(stack, stack_pop(stack)). Base of ra/rb/rr.',
		hard: 'In one line: C evaluates the argument (stack_pop) first and only then calls stack_push_bottom.'
	},
	stack_reverse_rotate: {
		help: 'Format: numbers of the stack.',
		tech: 'stack_push(stack, stack_pop_bottom(stack)). Base of rra/rrb/rrr.',
		hard: 'O(1) thanks to the bottom pointer and the above pointer of each node.'
	},
	stack_clear: {
		help: 'Format: numbers of the stack.',
		tech: 'while (size) free(stack_pop(stack)).',
		hard: 'stack_pop updates size, so the loop ends by itself. Valgrind: 0 bytes lost.'
	},
	stack_is_sorted: {
		help: 'Format: numbers of the stack.',
		tech: 'Compares each node with the one below; at the first pair out of order it returns 0.',
		hard: 'Checking only neighbours is enough: if every pair of neighbours is in order, the whole list is (transitivity). O(n).'
	},
	stack_contains: {
		help: 'Format: numbers of the stack | value to find.',
		tech: 'Linear search, O(n). Used to find duplicates during parsing.',
		hard: 'Compares VALUES (int), not pointers.'
	},
	node_new: {
		help: 'A value.',
		tech: 'malloc of a t_node; value = value, index = -1 (rank not computed), keep = 0, above = below = NULL.',
		hard: 'malloc does not clear memory: ALL fields must be written. If malloc fails it returns NULL and the parsing gives Error.'
	},
	record_op: {
		help: 'Format: operations already in the buffer | new operation.',
		tech: '"Peephole" optimization: compares with ops[ops_len - 1]. If inverse_of(last) == op, ops_len-- (both cancel). If merge_of(last, op) exists, the last one is replaced by the merged op. Else it is saved at the end (with grow when full).',
		hard: 'The final result on the stacks is EXACTLY the same, with fewer lines. It works in a chain: "pb pa" cancels and then the operation before pb is the last again and can cancel with the next one. The algorithms stay simple (they do not care about this) and the output is shorter.'
	},
	inverse_of: {
		help: 'One operation (ra, OP_RA, ...).',
		tech: 'pa↔pb, ra↔rra, rb↔rrb, rr↔rrr. Swaps are their own inverse.',
		hard: 'sa twice = nothing, so inverse_of(sa) = sa.'
	},
	merge_of: {
		help: 'Two operations in a row.',
		tech: 'ra+rb → rr, rra+rrb → rrr, sa+sb → ss (in any order). Else OP_NONE.',
		hard: 'Only merges operations on DIFFERENT stacks: ra+ra is not rr.'
	},
	grow: {
		help: 'The operations of the full buffer.',
		tech: 'ops_cap: 0 → 1024, then ×2. malloc of the new array, copy, free of the old one. If malloc fails: exit_error.',
		hard: 'Doubling (not adding 1) makes the total cost of the copies O(n): amortized O(1) per operation. If malloc failed, the output would be incomplete and give KO: so it ends with Error.'
	},
	flush_ops: {
		help: 'Numbers: sorts them first and then shows the buffer being written.',
		tech: 'For each op of the buffer: writes op_name + "\\n" to stdout and increments stats.count[op].',
		hard: 'The --bench counts are made HERE, so they count exactly what was written (after the peephole), not what the algorithms asked for.'
	},
	op_name: {
		help: 'A code (OP_RRA, rra or a number 0-10).',
		tech: 'Chain of ifs from the t_op code to the string.',
		hard: 'Returns string literals (constants): no free needed. The checker (bonus) uses it again to recognise the lines.'
	},
	exit_error: {
		help: A_B_EN,
		tech: 'free_all + "Error\\n" to stderr + exit(1). Used when a malloc fails in the middle of the sort.',
		hard: 'Even when exiting with an error the subject asks for zero leaks: so it frees before exit.'
	},
	free_all: {
		help: A_B_OPS_EN,
		tech: 'stack_clear on A and B, free(ops) and fields set to 0/NULL.',
		hard: 'Setting ops = NULL after free makes calling free_all twice safe (free(NULL) does nothing).'
	},
	ft_putstr_fd: {
		help: 'Format: text | fd (1 = stdout, 2 = stderr).',
		tech: 'write(fd, s, ft_strlen(s)): one system call.',
		hard: 'The checker reads stdout. So "Error" and --bench go to stderr: they do not break the list of operations.'
	},
	ft_putnbr_fd: {
		help: 'Format: number | fd.',
		tech: 'Recursion: if n >= 10, it writes n / 10 first; then the last digit \'0\' + n % 10. The sign is handled at the start.',
		hard: 'Recursion gives the right order for free: the leftmost digit is written by the deepest call. n is long long, so -n never overflows for int values.'
	},
	measure_disorder: {
		help: 'The numbers of A.',
		tech: 'mistakes = pairs out of order (count_mistakes); pairs = n(n-1)/2. disorder = mistakes / pairs, but both integers are kept.',
		hard: 'It must be called BEFORE any operation. pairs is long long: with 100 000 numbers, n(n-1)/2 does not fit in an int.'
	},
	count_mistakes: {
		help: 'The numbers of A.',
		tech: 'Two nested loops: for each first, goes through every second below it and adds (first->value > second->value). It is the number of inversions.',
		hard: 'It is O(n²) COMPARISONS but zero push_swap operations: the subject only counts operations. For 500 numbers that is ~125 000 comparisons, nothing.'
	},
	disorder_regime: {
		help: 'Format: mistakes pairs.',
		tech: 'disorder < 0.2 → SIMPLE; < 0.5 → MEDIUM; else COMPLEX. The thresholds come from the subject.',
		hard: 'Compares INTEGERS: mistakes * 5 < pairs is the same as mistakes/pairs < 0.2, with no floats and no rounding errors near the limit. mistakes == 0 (sorted list or 1 element) goes to SIMPLE.'
	},
	sort_stack: {
		help: 'Optional: a strategy flag, then the numbers.',
		tech: 'regime = strategy, or disorder_regime if ADAPTIVE. Already sorted: nothing. Adaptive with ≤ 5: sort_five. Adaptive with an easy shape: sort_shape. Else simple_sort / chunk_sort / quick_sort by the regime.',
		hard: 'The shortcuts (≤5 and shapes) are only used in ADAPTIVE mode: with a forced flag the program always uses the asked algorithm (that is what the subject wants to compare). The saved regime is still the disorder one, so --bench shows the right class.'
	},
	assign_indices: {
		help: 'The numbers of A.',
		tech: 'For each node, index = how many values of A are smaller. O(n²) comparisons, zero operations.',
		hard: 'After this the algorithms only work with ranks 0..n-1, without gaps. That gives exact pivots (n/3, 2n/3), windows by rank and the next biggest without searching values.'
	},
	forward_is_cheaper: {
		help: 'Format: position size.',
		tech: 'position (ra) < size - position (rra)?',
		hard: 'On a tie (position == size/2) it chooses rotating down; both cost the same.'
	},
	node_position: {
		help: 'Format: A | B | value of the node to find (in A).',
		tech: 'Walks from the top until it finds the POINTER target. Returns -1 if it is not there.',
		hard: 'Compares addresses (scan != target), not values: it looks for that exact node.'
	},
	bring_to_top: {
		help: 'Format: A | B | value of the node to bring to the top (looks in A, then in B).',
		tech: 'Computes the position; chooses ra/rb if the position is in the top half, rra/rrb if it is in the bottom half; repeats until target is the top.',
		hard: 'void (*rotate)(t_ps *) is a FUNCTION POINTER: it saves which of the 4 operations to use and calls it in the loop. Avoids writing 4 almost equal loops.'
	},
	sort_small: {
		help: 'Up to 3 numbers.',
		tech: 'Sorted: nothing. 2 elements: sa. 3 elements: sort_three.',
		hard: 'With 3 elements there are 6 possible orders and all of them are solved with at most 2 operations.'
	},
	sort_three: {
		help: 'Exactly 3 numbers.',
		tech: 'Finds the biggest. Top → ra; middle → rra; bottom → nothing. Then sa if the top is bigger than the second.',
		hard: 'Once the biggest is at the bottom, only 2 orders are left for the top two: right or swapped. At most 2 operations.'
	},
	find_min: {
		help: 'The numbers of A.',
		tech: 'Linear search for the smallest value; returns the node.',
		hard: 'Compares values (not ranks) because sort_five runs without assign_indices.'
	},
	sort_five: {
		help: '4 or 5 numbers (also works with 3).',
		tech: 'While size > 3 and not sorted: bring_to_top(min) + pb. Then sort_small and pa until B is empty.',
		hard: 'Stops early if A is already sorted (e.g. 2 1 3 4 5: after taking out 1 the rest is sorted). At most ~12 operations for 5 numbers.'
	},
	sort_shape: {
		help: 'The numbers of A.',
		tech: 'rotation_start finds the start of a rotated sorted list → bring_to_top. is_reversed → sort_reversed (~3n). Else returns 0.',
		hard: 'A rotated list has high disorder (up to 0.5) and would go to the quick sort, but rotating is enough: 250 operations instead of thousands. All O(n), so no complexity class is broken.'
	},
	rotation_start: {
		help: 'The numbers of A.',
		tech: 'Counts the drops (scan > scan->below). More than one → NULL. With one: the bottom must be smaller than the top (the circle closes). Returns the node after the drop (the minimum).',
		hard: 'Without the last test, "4 5 6 1 2 7" would pass (only one drop), but 7 > 4 breaks the circular order.'
	},
	is_reversed: {
		help: 'The numbers of A.',
		tech: 'At the first pair going up it returns 0.',
		hard: 'It is only called after rotation_start fails.'
	},
	sort_reversed: {
		help: 'Numbers in decreasing order.',
		tech: 'While A is not empty: rra (the smallest comes to the top) + pb. Then pa until B is empty. A ends sorted.',
		hard: 'It would be 3n operations, but the total is 3n - 5 (295 for 100, 1495 for 500): the last rra does nothing (A has 1 element, op_rra does not record) and the buffer cancels the last two pb with the first two pa (pb followed by pa = nothing).'
	},
	simple_sort: {
		help: 'The numbers of A.',
		tech: '1) assign_indices; 2) mark_lis marks the longest increasing subsequence (keep); 3) push_unkept sends the others to B; 4) while B is not empty: cheapest_insert picks the node of B with fewest rotations and insert_one inserts it; 5) bring_to_top of the smallest.',
		hard: 'It is the "insertion sort adaptation" the subject suggests for O(n²): each insertion costs at most n rotations and there are at most n insertions. The big gain: with low disorder the LIS is almost everything, so almost nothing moves (~2 100 operations for 500 numbers with 13% disorder).'
	},
	mark_lis: {
		help: 'The numbers of A (the ranks are computed).',
		tech: 'One malloc of 3n ints (rank, len, prev). copy_ranks, lis_lengths (dynamic programming), picks the index with the biggest len and mark_nodes sets keep = 1. Returns the size.',
		hard: 'buf + n and buf + 2 * n: pointer arithmetic to get 3 arrays from one malloc (one free, less error code).'
	},
	lis_lengths: {
		help: 'The ranks (from top to bottom).',
		tech: 'Classic dynamic programming, O(n²): len[i] = 1 + max(len[j]) for j < i with rank[j] < rank[i]; prev[i] keeps the chosen j.',
		hard: 'It reuses answers already computed (that is dynamic programming): for i it only looks at the earlier j, which are already solved. prev[] lets us rebuild the subsequence later.'
	},
	copy_ranks: {
		help: 'The numbers of A.',
		tech: 'rank[i] = index of the i-th node from the top.',
		hard: 'In an array, rank[j] is direct O(1) access; in the linked list you would walk j nodes.'
	},
	mark_nodes: {
		help: 'The numbers of A.',
		tech: 'Follows prev[] from last, setting len[i] = 0; then walks A and sets keep = (len[i] == 0).',
		hard: 'Reuses the len array as a marker (0 is never a valid length): no extra memory needed.'
	},
	push_unkept: {
		help: 'The numbers of A (the LIS is computed first).',
		tech: 'While to_push > 0: top with keep → ra; else pb and to_push--.',
		hard: 'Stops when all were pushed (to_push == 0), without a full turn. The ra left would be waste.'
	},
	cheapest_insert: {
		help: A_B_EN + ' A must be sorted in a circle.',
		tech: 'For each node of B at position pos: target = insert_target(A, rank); ca = rotation(position of target in A); cb = rotation(pos in B); cost = |ca| + |cb|. Saves the minimum in *rot_a and *rot_b.',
		hard: 'It is the core of the "Turk" algorithm. Always picking the cheapest (greedy) cuts the operations a lot. The rotations have a sign (+ up, − down) so insert_one can use rr/rrr when both go the same way.'
	},
	insert_target: {
		help: 'Format: A | B (looks for the place of the top of B in A).',
		tech: 'The node of A with the smallest rank bigger than rank. If there is none (rank is the biggest), returns the smallest of A.',
		hard: 'A is sorted "in a CIRCLE" (it can be rotated). Putting the biggest right before the smallest keeps the circle right, so the "no bigger one" case returns the smallest.'
	},
	rotation: {
		help: 'Format: position size.',
		tech: 'pos <= size / 2 → pos (ra); else pos - size (negative, rra).',
		hard: 'Keeping the DIRECTION in the sign lets us know later if A and B rotate the same way (rr/rrr).'
	},
	total_cost: {
		help: 'Format: rot_a rot_b.',
		tech: '|rot_a| + |rot_b|.',
		hard: 'It does not subtract the combined rotations (rr): a simple estimate, easy to defend; in practice it already gives great results.'
	},
	insert_one: {
		help: 'Format: A | B | rot_a rot_b.',
		tech: 'While both rotations have the same sign: rr or rrr. The rest with rotate_stack on A and on B. Then pa.',
		hard: 'rr counts as ONE operation but rotates both stacks: it saves operations every time A and B rotate the same way.'
	},
	rotate_stack: {
		help: 'Format: A | B | stack times (a or b; times with sign).',
		tech: 'times > 0: ra/rb and times--; times < 0: rra/rrb and times++.',
		hard: 'The sign comes from rotation(): the same function works for both directions.'
	},
	find_smallest: {
		help: 'The numbers of A.',
		tech: 'Like find_min, but compares index (rank).',
		hard: 'At the end of Simple, A is sorted but rotated: bringing the smallest to the top finishes the job.'
	},
	chunk_sort: {
		help: 'The numbers of A.',
		tech: 'assign_indices; push_window(width ≈ 1.5√n) sends everything to B; pull_max always brings back the biggest of B.',
		hard: 'Complexity: each full turn of A (≤ n ra) sends at least width elements → ≤ n/width = O(√n) turns → O(n√n). In B the biggest is always O(width) places from one end → bringing all back costs O(n√n).'
	},
	window_width: {
		help: 'The size n.',
		tech: 'Integer square root by trial (root*root < size) and returns root + root / 2.',
		hard: 'sqrt cannot be used (math.h is not in the allowed functions). The loop costs O(√n), nothing. The 1.5 factor was chosen by measuring (100 and 500 numbers).'
	},
	push_window: {
		help: 'Format: numbers | width (optional).',
		tech: 'pushed = how many already went. rank ≤ pushed → pb + rb; rank ≤ pushed + width → pb; else ra.',
		hard: 'The window SLIDES with each pb (no fixed blocks). So there are never "empty" turns and B gets a "mountain" shape: biggest near the top, smallest at the bottom.'
	},
	pull_max: {
		help: A_B_EN + ' A must hold the biggest ones, sorted.',
		tech: 'top_rank = biggest missing rank. big = find_rank(top_rank), second = find_rank(top_rank - 1). If cost(second) + 1 < cost(big): bring second, pa, bring big, pa, sa. Else bring big and pa.',
		hard: 'The "+1" is the cost of the extra sa. While B rotates to bring second, big gets closer to the top "for free". Saves ~10% of the operations.'
	},
	find_rank: {
		help: 'Format: A | B | rank to find.',
		tech: 'Linear search by index; NULL if it is not there.',
		hard: 'It can return NULL (e.g. second when only one is left): that is why pull_max tests big && second.'
	},
	cost_of: {
		help: 'Format: A | B | value of the node in B.',
		tech: 'Position pos; returns pos (rb) or size - pos (rrb).',
		hard: 'Returns a cost that is always positive (it does not keep the direction): it is only used to compare.'
	},
	quick_sort: {
		help: 'The numbers of A.',
		tech: 'assign_indices and sort_chunk of the whole block {TOP_A, n, 0}.',
		hard: 'It is a 3-way quick sort that uses 4 "places" (top/bottom of A/B) instead of only 2 stacks. Each level costs O(n) and there are log₃(n) levels → O(n log n).'
	},
	sort_chunk: {
		help: 'The numbers of A (the first block is the whole A).',
		tech: 'normalize; if size ≤ 2: sort_tiny. Else split_chunk into parts[0] (biggest), parts[1] (middle), parts[2] (smallest) and recursion in that order.',
		hard: 'The ORDER of the recursion: biggest first, because A is built from the bottom up and each sorted block ends on top of A, above the previous one. The call stack is log₃(n) deep (≈ 6 for 500).'
	},
	split_chunk: {
		help: 'The numbers of A (the block is the whole A, on top).',
		tech: 'Pivots low = lo + size/3 and high = lo + 2·size/3. For each node of the block: index ≥ high → parts[0]; ≥ low → parts[1]; else parts[2]; move_node to dest[part].',
		hard: 'Since the ranks are 0..n-1 without gaps, the pivots ALWAYS split into exact thirds: there is no "bad pivot" and the O(n²) worst case of the classic quick sort cannot happen.'
	},
	destinations: {
		help: 'A place: TOP_A, BOTTOM_A, TOP_B or BOTTOM_B.',
		tech: 'Biggest → A (TOP_A, or BOTTOM_A if the block is already at TOP_A); middle → the other free place; smallest → B (BOTTOM_B, or TOP_B if the block is at BOTTOM_B).',
		hard: 'The 3 destinations are always different from the source and from each other. The biggest go to A because that is where they end; the smallest go to B because they are the last to come back.'
	},
	init_part: {
		help: 'Format: PLACE lo.',
		tech: 'loc, size = 0, lo.',
		hard: 'size starts at 0 and counts the nodes as split_chunk moves them.'
	},
	normalize: {
		help: 'Format: A | B | PLACE size.',
		tech: 'BOTTOM_A with a.size == size → TOP_A; the same for B.',
		hard: 'Reading from the bottom costs one rra per node; reading from the top costs nothing. Saves thousands of operations with 500 numbers.'
	},
	sort_tiny: {
		help: 'Format: A | B | PLACE size (≤ 2).',
		tech: 'Moves each node to TOP_A (if it is not there) and does sa if the top 2 are swapped.',
		hard: 'Moving 2 nodes from B to A one by one can reverse their order: the final sa fixes any case.'
	},
	node_at: {
		help: 'Format: A | B | PLACE.',
		tech: 'Returns a.top, a.bottom, b.top or b.bottom.',
		hard: 'The quick sort only needs these 4 nodes: every operation works on the ends.'
	},
	move_node: {
		help: 'Format: A | B | SOURCE DESTINATION.',
		tech: '1) from is a bottom → rra/rrb; 2) change of stack → pb/pa; 3) to is a bottom → ra/rb.',
		hard: 'Each step is optional, so it costs 1 to 3 operations. With the buffer, sequences like "ra" followed by "rra" cancel by themselves.'
	},
	print_bench: {
		help: 'Optional: strategy flag, then the numbers.',
		tech: 'Writes to stderr: disorder (%), strategy/complexity, total_ops and the count of each of the 11 operations in two lines.',
		hard: 'All on stderr (fd 2): "./push_swap --bench ... | ./checker" still works, because the pipe only carries stdout.'
	},
	print_disorder: {
		help: 'Format: mistakes pairs.',
		tech: 'hundredths = round(mistakes · 10000 / pairs) with integers: (m·20000 + p) / (2p). Writes hundredths/100, ".", a leading zero if needed, hundredths%100.',
		hard: 'round(x) = floor(x + 0.5) = floor((2x + 1) / 2). Multiplying everything by 2p gives the formula with integers only. Without printf (not allowed) the 0 of "5.07" must be written by hand.'
	},
	strategy_name: {
		help: 'ADAPTIVE, SIMPLE, MEDIUM or COMPLEX.',
		tech: 'Turns the enum into text.',
		hard: 'Shows the ASKED strategy (the regime appears in the complexity next to it).'
	},
	regime_complexity: {
		help: 'SIMPLE, MEDIUM or COMPLEX.',
		tech: 'O(n^2), O(n√n) or O(n log n).',
		hard: 'In adaptive mode it shows the class the disorder chose.'
	},
	total_ops: {
		help: '11 counts in the order sa sb ss pa pb ra rb rr rra rrb rrr.',
		tech: 'Adds stats.count[0..10].',
		hard: 'count[op++]: uses op and only then adds 1 (post-increment).'
	},
	checker_main: {
		help: 'Format: arguments | what reaches stdin (use \\n).',
		tech: 'stack_init, parse_arguments (the same as push_swap), run_ops reads and applies the stdin lines, then checks stack_is_sorted(A) && b.size == 0. Errors → "Error" to stderr with code 1.',
		hard: 'Uses the parsing and the stacks of push_swap: the numbers are checked in exactly the same way. finish frees everything and chooses the exit code in one function.'
	},
	run_ops: {
		help: 'Format: numbers of A | stdin (use \\n).',
		tech: 'read_line → parse_op → apply_op, until read_line returns 0 (end) or -1 (error).',
		hard: 'Returns the status of the last read: 0 = clean end, -1 = bad line (no \\n or too long) or invalid operation.'
	},
	read_line: {
		help: 'What is on stdin (use \\n).',
		tech: 'read(0, &c, 1) in a loop; keeps up to 4 characters in line[5]; returns 1 (line), 0 (end), -1 (error: > 4 letters, read error, or last line without \\n).',
		hard: 'Reading byte by byte avoids keeping leftovers between calls (no get_next_line, no static variables). The limit of 4 protects the 5-byte buffer. A last line without \\n is treated as an error, like the official checker.'
	},
	parse_op: {
		help: 'One line.',
		tech: 'Compares with op_name(op) for op from 0 to 10. OP_NONE if none.',
		hard: 'Uses op_name again: the checker accepts EXACTLY the names push_swap writes.'
	},
	same_text: {
		help: 'Format: text 1 | text 2.',
		tech: 'Full comparison of two strings.',
		hard: 'It is static in another file: the checker does not compile flags.c, so it has its own copy of same_word.'
	},
	apply_op: {
		help: 'Format: A | B | operation.',
		tech: 'Calls stack_swap / stack_send / stack_rotate / stack_reverse_rotate directly. ss, rr and rrr trigger two ifs.',
		hard: 'It does not use op_sa etc. (those record into the buffer). The stack functions already ignore impossible moves.'
	},
	finish: {
		help: 'Format: A | B | message | fd.',
		tech: 'stack_clear(a), stack_clear(b), ft_putstr_fd(msg, fd); returns 1 if fd == 2, else 0.',
		hard: 'One function for the 4 exits of main: no repeated code and no leaks.'
	}
};

/* The 11 operations: short text in English. */
const OP_SHORT_EN = {
	sa: 'swaps the top two of A', sb: 'swaps the top two of B', ss: 'sa and sb at the same time',
	pa: 'top of B → top of A', pb: 'top of A → top of B',
	ra: 'the first of A becomes the last', rb: 'the first of B becomes the last', rr: 'ra and rb at the same time',
	rra: 'the last of A becomes the first', rrb: 'the last of B becomes the first', rrr: 'rra and rrb at the same time'
};
const OP_CALL_EN = {
	ss: 'stack_swap on A and on B', rr: 'stack_rotate on A and on B', rrr: 'stack_reverse_rotate on A and on B'
};

(function opEntriesEn() {
	const partner = { sa: 'sb', sb: 'sa', ra: 'rb', rb: 'ra', rra: 'rrb', rrb: 'rra' };
	for (const name of OP_NAMES) {
		const pt = CATALOG.find(e => e.id === 'op_' + name);
		const call = OP_CALL_EN[name] || /chama (.*) e depois/.exec(pt.tech)[1];
		const inverse = OP_NAMES[inverse_of(OP[name.toUpperCase()])];
		CATALOG_EN['op_' + name] = {
			short: OP_SHORT_EN[name],
			help: A_B_OPS_EN,
			tech: 'Checks if the operation is possible; if it is, calls ' + call + ' and then record_op(ps, OP_' + name.toUpperCase() + ') to save it in the buffer.',
			hard: 'If the operation is not possible (empty stack or 1 element), it leaves WITHOUT recording: so an operation that does nothing is never written. The recording goes through the buffer, which can cancel or merge it with the previous operation (try the preset "| ' + inverse + '"'
				+ (partner[name] ? ' or "| ' + partner[name] + '"' : '') + ').'
		};
	}
})();

/* Saves the Portuguese text once, then copies the text of LANG in. */
function applyCatalogLang() {
	const fields = ['help', 'tech', 'hard', 'short'];
	for (const e of CATALOG) {
		if (!e._pt) {
			e._pt = {};
			for (const f of fields)
				e._pt[f] = e[f];
		}
		const en = CATALOG_EN[e.id] || {};
		for (const f of fields)
			e[f] = LANG === 'en' && en[f] !== undefined ? en[f] : e._pt[f];
	}
	for (const g of GROUPS) {
		if (g._pt === undefined)
			g._pt = g.title;
		g.title = LANG === 'en' ? GROUPS_EN[g.id] : g._pt;
	}
}
applyCatalogLang();
