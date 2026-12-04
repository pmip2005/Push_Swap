/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   insert_cost.c                                      :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/12/03 21:44:46 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Rotations to bring position pos to the top by the short way: */
/* positive = that many ra/rb, negative = that many rra/rrb.    */
static int	rotation(int pos, int size)
{
	if (pos <= size / 2)
		return (pos);
	return (pos - size);
}

/* The node of A that must be on top so rank goes in the right place:  */
/* the one with the smallest rank bigger than rank. If there is none   */
/* (rank is the biggest), it is the smallest of A, because A is sorted */
/* in a circle (the biggest comes before the smallest).                */
static t_node	*insert_target(t_stack *a, int rank)
{
	t_node	*scan;
	t_node	*best;
	t_node	*smallest;

	best = NULL;
	smallest = a->top;
	scan = a->top;
	while (scan)
	{
		if (scan->index > rank && (!best || scan->index < best->index))
			best = scan;
		if (scan->index < smallest->index)
			smallest = scan;
		scan = scan->below;
	}
	if (!best)
		return (smallest);
	return (best);
}

/* Total cost: rotations in A plus rotations in B. */
static int	total_cost(int rot_a, int rot_b)
{
	if (rot_a < 0)
		rot_a = -rot_a;
	if (rot_b < 0)
		rot_b = -rot_b;
	return (rot_a + rot_b);
}

/* Looks at all of B and chooses the node that is cheapest to put in A:  */
/* the one that needs the fewest rotations (in A to get its place        */
/* ready, in B to bring it to the top). Saves them in *rot_a and *rot_b. */
void	cheapest_insert(t_ps *ps, int *rot_a, int *rot_b)
{
	t_node	*scan;
	t_node	*target;
	int		pos;
	int		ca;
	int		best;

	best = -1;
	pos = 0;
	scan = ps->b.top;
	while (scan)
	{
		target = insert_target(&ps->a, scan->index);
		ca = rotation(node_position(&ps->a, target), ps->a.size);
		if (best < 0 || total_cost(ca, rotation(pos, ps->b.size)) < best)
		{
			best = total_cost(ca, rotation(pos, ps->b.size));
			*rot_a = ca;
			*rot_b = rotation(pos, ps->b.size);
		}
		scan = scan->below;
		pos++;
	}
}
