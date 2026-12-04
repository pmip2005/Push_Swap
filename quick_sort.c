/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   quick_sort.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/19 18:34:30 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* A block at the bottom of a stack that has only this block is also at */
/* the top. Using the top saves rra/rrb rotations.                      */
static void	normalize(t_ps *ps, t_chunk *chunk)
{
	if (chunk->loc == BOTTOM_A && ps->a.size == chunk->size)
		chunk->loc = TOP_A;
	else if (chunk->loc == BOTTOM_B && ps->b.size == chunk->size)
		chunk->loc = TOP_B;
}

/* Base case (block with 0, 1 or 2 numbers): moves them to the top of A */
/* and, if there are 2 in the wrong order, does sa.                     */
static void	sort_tiny(t_ps *ps, t_chunk *chunk)
{
	int	i;

	i = 0;
	while (chunk->loc != TOP_A && i++ < chunk->size)
		move_node(ps, chunk->loc, TOP_A);
	if (chunk->size == 2 && ps->a.top->index > ps->a.top->below->index)
		op_sa(ps);
}

/* Sorts the block and leaves it on top of A, above the part that is  */
/* already sorted. It splits the block in three parts and sorts first */
/* the big part, then the middle part, then the small part. Each one  */
/* ends on top of the one before.                                     */
static void	sort_chunk(t_ps *ps, t_chunk *chunk)
{
	t_chunk	parts[3];

	normalize(ps, chunk);
	if (chunk->size <= 2)
	{
		sort_tiny(ps, chunk);
		return ;
	}
	split_chunk(ps, chunk, parts);
	sort_chunk(ps, &parts[0]);
	sort_chunk(ps, &parts[1]);
	sort_chunk(ps, &parts[2]);
}

/* Complex O(n log n) - quick sort with 3 parts and 4 places:            */
/* each block is at the top or the bottom of A or B. Two pivots (ranks   */
/* at 1/3 and 2/3 of the block) split it. Each number goes to one of the */
/* 3 other places with at most 3 operations. Each level of recursion     */
/* costs O(n) and the blocks are 3 times smaller at each level, so       */
/* there are log3(n) levels. Total: O(n log n) operations.               */
void	quick_sort(t_ps *ps)
{
	t_chunk	all;

	if (ps->a.size <= 3)
		sort_small(ps);
	else
	{
		assign_indices(&ps->a);
		all.loc = TOP_A;
		all.size = ps->a.size;
		all.lo = 0;
		sort_chunk(ps, &all);
	}
}
