/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   sort_small.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/17 17:04:03 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Sorts exactly three values with at most two operations:           */
/* puts the biggest at the bottom and, if needed, swaps the top two. */
static void	sort_three(t_ps *ps)
{
	t_node	*largest;
	t_node	*scan;

	largest = ps->a.top;
	scan = ps->a.top;
	while (scan)
	{
		if (scan->value > largest->value)
			largest = scan;
		scan = scan->below;
	}
	if (largest == ps->a.top)
		op_ra(ps);
	else if (largest != ps->a.bottom)
		op_rra(ps);
	if (ps->a.top->value > ps->a.top->below->value)
		op_sa(ps);
}

/* Sorts A when it has at most three elements. */
void	sort_small(t_ps *ps)
{
	if (stack_is_sorted(&ps->a))
		return ;
	if (ps->a.size == 2)
		op_sa(ps);
	else if (ps->a.size == 3)
		sort_three(ps);
}

/* Returns the node with the smallest value of A. */
static t_node	*find_min(t_stack *a)
{
	t_node	*smallest;
	t_node	*scan;

	smallest = a->top;
	scan = a->top;
	while (scan)
	{
		if (scan->value < smallest->value)
			smallest = scan;
		scan = scan->below;
	}
	return (smallest);
}

/* Cases with 4 and 5 elements - take out the minimum: while A has more */
/* than 3 elements and is not sorted, bring the minimum to the top by   */
/* the short way and send it to B. Sort the last 3, then pa all back.   */
/* For up to 5 elements this costs at most about 12 operations.         */
void	sort_five(t_ps *ps)
{
	while (ps->a.size > 3 && !stack_is_sorted(&ps->a))
	{
		bring_to_top(ps, find_min(&ps->a), 'a');
		op_pb(ps);
	}
	sort_small(ps);
	while (ps->b.size)
		op_pa(ps);
}
