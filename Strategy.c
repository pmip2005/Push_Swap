#include "PushSwap.h"

static long long	count_inversions(t_stack *a)
{
	t_node		*first;
	t_node		*second;
	long long	inversions;

	inversions = 0;
	first = a->top;
	while (first)
	{
		second = first->below;
		while (second)
		{
			inversions += (first->value > second->value);
			second = second->below;
		}
		first = first->below;
	}
	return (inversions);
}

void	set_disorder(t_stack *a, t_stats *stats)
{
	long long	pairs;

	pairs = (long long)a->size * (a->size - 1) / 2;
	if (pairs == 0)
		stats->disorder = 0.0;
	else
		stats->disorder = count_inversions(a) * 100.0 / pairs;
}

static t_strategy	adaptive_strategy(t_stack *a)
{
	long long	mistakes;
	long long	total_pairs;

	mistakes = count_inversions(a);
	total_pairs = (long long)a->size * (a->size - 1) / 2;
	if (mistakes <= (total_pairs - 1) / 5)
		return (SIMPLE);
	if (mistakes <= (total_pairs - 1) / 2)
		return (MEDIUM);
	return (COMPLEX);
}

t_strategy	sort_stack(t_stack *a, t_stack *b, t_strategy strategy,
	t_stats *stats)
{
	t_strategy	used;

	used = strategy;
	if (a->size > 5 && strategy == ADAPTIVE)
		used = adaptive_strategy(a);
	if (stack_is_sorted(a))
		return (used);
	if (a->size == 2 && (strategy == ADAPTIVE || strategy == SIMPLE))
		op_ra(a, stats);
	else if (a->size == 3 && (strategy == ADAPTIVE || strategy == SIMPLE))
		sort_three(a, stats);
	else if (a->size <= 5 && strategy == ADAPTIVE)
		sort_five(a, b, stats);
	else if (used == SIMPLE)
		sort_five(a, b, stats);
	else if (used == MEDIUM)
		chunk_sort(a, b, stats);
	else
		radix_sort(a, b, stats);
	return (used);
}
