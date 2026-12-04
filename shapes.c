/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   shapes.c                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/12/03 21:44:46 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* If A is a sorted list that was rotated (e.g. 4 5 6 1 2 3), returns */
/* the node where the order starts (the smallest); else returns NULL. */
/* There is at most one "step down" and the bottom must be smaller    */
/* than the top.                                                      */
static t_node	*rotation_start(t_stack *a)
{
	t_node	*scan;
	t_node	*start;

	start = NULL;
	scan = a->top;
	while (scan->below)
	{
		if (scan->value > scan->below->value)
		{
			if (start)
				return (NULL);
			start = scan->below;
		}
		scan = scan->below;
	}
	if (start && a->bottom->value > a->top->value)
		return (NULL);
	return (start);
}

/* Returns 1 if A goes from big to small, from top to bottom. */
static int	is_reversed(t_stack *a)
{
	t_node	*scan;

	scan = a->top;
	while (scan->below)
	{
		if (scan->value < scan->below->value)
			return (0);
		scan = scan->below;
	}
	return (1);
}

/* A goes from big to small: rra brings the smallest to the top and pb */
/* sends it to B. At the end B has the biggest on top and pa moves all */
/* back in order. About 3n operations.                                 */
static void	sort_reversed(t_ps *ps)
{
	while (ps->a.size)
	{
		op_rra(ps);
		op_pb(ps);
	}
	while (ps->b.size)
		op_pa(ps);
}

/* Shapes that the adaptive mode solves at once, in O(n) operations:    */
/*   - sorted list that was rotated -> just rotate the smallest to top; */
/*   - list from big to small       -> sort_reversed.                   */
/* Returns 1 if A is now sorted, 0 if it was not one of these shapes.   */
int	sort_shape(t_ps *ps)
{
	t_node	*start;

	start = rotation_start(&ps->a);
	if (start)
	{
		bring_to_top(ps, start, 'a');
		return (1);
	}
	if (is_reversed(&ps->a))
	{
		sort_reversed(ps);
		return (1);
	}
	return (0);
}
