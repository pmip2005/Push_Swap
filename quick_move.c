/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   quick_move.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/12/03 20:52:55 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* The node that is at place loc. */
t_node	*node_at(t_ps *ps, t_loc loc)
{
	if (loc == TOP_A)
		return (ps->a.top);
	if (loc == BOTTOM_A)
		return (ps->a.bottom);
	if (loc == TOP_B)
		return (ps->b.top);
	return (ps->b.bottom);
}

/* Moves the node from place from to place to (from != to), in 3 steps:   */
/* 1. if it is at a bottom, bring it to the top of its stack (rra / rrb); */
/* 2. if it goes to the other stack, push it there (pb / pa);             */
/* 3. if it goes to a bottom, rotate it there (ra / rb).                  */
/* Each move costs at most 3 operations.                                  */
void	move_node(t_ps *ps, t_loc from, t_loc to)
{
	int	from_a;
	int	to_a;

	from_a = (from == TOP_A || from == BOTTOM_A);
	to_a = (to == TOP_A || to == BOTTOM_A);
	if (from == BOTTOM_A)
		op_rra(ps);
	else if (from == BOTTOM_B)
		op_rrb(ps);
	if (from_a && !to_a)
		op_pb(ps);
	else if (!from_a && to_a)
		op_pa(ps);
	if (to == BOTTOM_A)
		op_ra(ps);
	else if (to == BOTTOM_B)
		op_rb(ps);
}
