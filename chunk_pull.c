/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   chunk_pull.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/19 18:34:30 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Finds the node with this rank in B. */
static t_node	*find_rank(t_stack *b, int rank)
{
	t_node	*scan;

	scan = b->top;
	while (scan && scan->index != rank)
		scan = scan->below;
	return (scan);
}

/* Smallest number of rotations to bring target to the top of B. */
static int	cost_of(t_stack *b, t_node *target)
{
	t_node	*scan;
	int		pos;

	pos = 0;
	scan = b->top;
	while (scan != target)
	{
		scan = scan->below;
		pos++;
	}
	if (forward_is_cheaper(pos, b->size))
		return (pos);
	return (b->size - pos);
}

/* Moves the biggest rank of B back to A.                             */
/* If the second biggest is much closer to the top, it moves that one */
/* first, then the biggest, and fixes the order with one sa.          */
void	pull_max(t_ps *ps)
{
	t_node	*big;
	t_node	*second;
	int		top_rank;

	if (!ps->b.size)
		return ;
	top_rank = ps->a.size + ps->b.size - 1;
	if (ps->a.size && ps->a.top->index <= top_rank)
		top_rank = ps->a.top->index - 1;
	big = find_rank(&ps->b, top_rank);
	second = find_rank(&ps->b, top_rank - 1);
	if (big && second
		&& cost_of(&ps->b, second) + 1 < cost_of(&ps->b, big))
	{
		bring_to_top(ps, second, 'b');
		op_pa(ps);
		bring_to_top(ps, big, 'b');
		op_pa(ps);
		op_sa(ps);
		return ;
	}
	bring_to_top(ps, big, 'b');
	op_pa(ps);
}
