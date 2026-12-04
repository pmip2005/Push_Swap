/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   insert_sort.c                                      :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/12/03 21:44:46 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Rotates one stack: times > 0 with ra/rb, times < 0 with rra/rrb. */
static void	rotate_stack(t_ps *ps, char stack, int times)
{
	while (times > 0)
	{
		if (stack == 'a')
			op_ra(ps);
		else
			op_rb(ps);
		times--;
	}
	while (times < 0)
	{
		if (stack == 'a')
			op_rra(ps);
		else
			op_rrb(ps);
		times++;
	}
}

/* Does the chosen rotations (positive = ra/rb, negative = rra/rrb). */
/* When both go the same way it uses rr/rrr. Then it does pa.        */
static void	insert_one(t_ps *ps, int rot_a, int rot_b)
{
	while (rot_a > 0 && rot_b > 0)
	{
		op_rr(ps);
		rot_a--;
		rot_b--;
	}
	while (rot_a < 0 && rot_b < 0)
	{
		op_rrr(ps);
		rot_a++;
		rot_b++;
	}
	rotate_stack(ps, 'a', rot_a);
	rotate_stack(ps, 'b', rot_b);
	op_pa(ps);
}

/* The node with the smallest value in A. */
static t_node	*find_smallest(t_stack *a)
{
	t_node	*scan;
	t_node	*smallest;

	smallest = a->top;
	scan = a->top;
	while (scan)
	{
		if (scan->index < smallest->index)
			smallest = scan;
		scan = scan->below;
	}
	return (smallest);
}

/* Goes through A: the to_push nodes that are not marked go to B (pb), */
/* the marked ones (keep) stay in A and go to the bottom (ra).         */
static void	push_unkept(t_ps *ps, int to_push)
{
	while (to_push > 0)
	{
		if (ps->a.top->keep)
			op_ra(ps);
		else
		{
			op_pb(ps);
			to_push--;
		}
	}
}

/* Simple O(n^2) - insertion sort:                                       */
/* 1. mark the longest part that is already sorted (mark_lis): it stays; */
/* 2. go through A, send the others to B (pb), rotate the marked (ra);   */
/* 3. while B is not empty, put the cheapest one of B in its right       */
/*    place in A (A stays sorted in a circle);                           */
/* 4. rotate A until the smallest is on top.                             */
/* Each insert costs at most n rotations and there are at most n         */
/* inserts: O(n^2). With low disorder almost all numbers stay in A, so   */
/* it costs much less.                                                   */
void	simple_sort(t_ps *ps)
{
	int	rot_a;
	int	rot_b;

	if (ps->a.size <= 5)
	{
		sort_five(ps);
		return ;
	}
	assign_indices(&ps->a);
	push_unkept(ps, ps->a.size - mark_lis(ps));
	while (ps->b.size)
	{
		cheapest_insert(ps, &rot_a, &rot_b);
		insert_one(ps, rot_a, rot_b);
	}
	bring_to_top(ps, find_smallest(&ps->a), 'a');
}
