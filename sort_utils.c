/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   sort_utils.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/18 22:10:01 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Gives each node its rank: how many values of A are smaller. */
/* After this the values are 0..n-1 with no gaps.              */
void	assign_indices(t_stack *a)
{
	t_node	*current;
	t_node	*scan;

	current = a->top;
	while (current)
	{
		current->index = 0;
		scan = a->top;
		while (scan)
		{
			if (scan->value < current->value)
				current->index++;
			scan = scan->below;
		}
		current = current->below;
	}
}

/* Is rotating up (ra/rb) cheaper than rotating down? */
int	forward_is_cheaper(int position, int size)
{
	return (position < size - position);
}

/* Position of target from the top (0 = top), or -1 if it is not there. */
int	node_position(t_stack *s, t_node *target)
{
	t_node	*scan;
	int		pos;

	pos = 0;
	scan = s->top;
	while (scan && scan != target)
	{
		pos++;
		scan = scan->below;
	}
	if (!scan)
		return (-1);
	return (pos);
}

/* Brings target to the top of the stack ('a' or 'b') by the short way. */
/* Does nothing if target is not in this stack.                         */
void	bring_to_top(t_ps *ps, t_node *target, char stack)
{
	t_stack	*s;
	int		pos;
	void	(*rotate)(t_ps *);

	s = &ps->a;
	if (stack == 'b')
		s = &ps->b;
	pos = node_position(s, target);
	if (pos < 0)
		return ;
	rotate = op_rra;
	if (stack == 'b')
		rotate = op_rrb;
	if (forward_is_cheaper(pos, s->size) && stack == 'a')
		rotate = op_ra;
	else if (forward_is_cheaper(pos, s->size))
		rotate = op_rb;
	while (s->top != target)
		rotate(ps);
}
