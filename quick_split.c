/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   quick_split.c                                      :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/19 18:34:30 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Where each part goes (0 = big, 1 = middle, 2 = small), for each place */
/* of the block. Big numbers always go to A and small numbers always go  */
/* to B, so they come back last:                                         */
/*   TOP_A    -> BOTTOM_A, TOP_B,    BOTTOM_B                            */
/*   BOTTOM_A -> TOP_A,    TOP_B,    BOTTOM_B                            */
/*   TOP_B    -> TOP_A,    BOTTOM_A, BOTTOM_B                            */
/*   BOTTOM_B -> TOP_A,    BOTTOM_A, TOP_B                               */
static void	destinations(t_loc loc, t_loc dest[3])
{
	dest[0] = TOP_A;
	if (loc == TOP_A)
		dest[0] = BOTTOM_A;
	dest[1] = BOTTOM_A;
	if (loc == TOP_A || loc == BOTTOM_A)
		dest[1] = TOP_B;
	dest[2] = BOTTOM_B;
	if (loc == BOTTOM_B)
		dest[2] = TOP_B;
}

/* Starts an empty part at place loc, with first rank lo. */
static void	init_part(t_chunk *part, t_loc loc, int lo)
{
	part->loc = loc;
	part->size = 0;
	part->lo = lo;
}

/* Splits the block in three parts with the pivots (ranks at 1/3, 2/3):  */
/* parts[0] = [high, end), parts[1] = [low, high), parts[2] = [lo, low). */
void	split_chunk(t_ps *ps, t_chunk *chunk, t_chunk parts[3])
{
	t_loc	dest[3];
	int		low;
	int		high;
	int		part;
	int		i;

	destinations(chunk->loc, dest);
	low = chunk->lo + chunk->size / 3;
	high = chunk->lo + 2 * chunk->size / 3;
	init_part(&parts[0], dest[0], high);
	init_part(&parts[1], dest[1], low);
	init_part(&parts[2], dest[2], chunk->lo);
	i = 0;
	while (i++ < chunk->size)
	{
		part = 2;
		if (node_at(ps, chunk->loc)->index >= high)
			part = 0;
		else if (node_at(ps, chunk->loc)->index >= low)
			part = 1;
		move_node(ps, chunk->loc, dest[part]);
		parts[part].size++;
	}
}
