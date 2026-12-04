/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   ops_buffer.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/12/03 20:52:55 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* The operation that undoes op (pa <-> pb, ra <-> rra, ...). A swap */
/* undoes itself.                                                    */
static t_op	inverse_of(t_op op)
{
	if (op == OP_PA)
		return (OP_PB);
	if (op == OP_PB)
		return (OP_PA);
	if (op == OP_RA)
		return (OP_RRA);
	if (op == OP_RRA)
		return (OP_RA);
	if (op == OP_RB)
		return (OP_RRB);
	if (op == OP_RRB)
		return (OP_RB);
	if (op == OP_RR)
		return (OP_RRR);
	if (op == OP_RRR)
		return (OP_RR);
	return (op);
}

/* Joins two operations in a row on different stacks into one           */
/* (ra + rb = rr, rra + rrb = rrr, sa + sb = ss). Else returns OP_NONE. */
static t_op	merge_of(t_op x, t_op y)
{
	if ((x == OP_RA && y == OP_RB) || (x == OP_RB && y == OP_RA))
		return (OP_RR);
	if ((x == OP_RRA && y == OP_RRB) || (x == OP_RRB && y == OP_RRA))
		return (OP_RRR);
	if ((x == OP_SA && y == OP_SB) || (x == OP_SB && y == OP_SA))
		return (OP_SS);
	return (OP_NONE);
}

/* Makes the buffer two times bigger. If malloc fails, it frees      */
/* everything, prints "Error" and stops, because the output would be */
/* incomplete.                                                       */
static void	grow(t_ps *ps)
{
	t_op	*bigger;
	int		i;

	if (ps->ops_cap == 0)
		ps->ops_cap = 1024;
	else
		ps->ops_cap *= 2;
	bigger = malloc(sizeof(t_op) * ps->ops_cap);
	if (!bigger)
		exit_error(ps);
	i = -1;
	while (++i < ps->ops_len)
		bigger[i] = ps->ops[i];
	free(ps->ops);
	ps->ops = bigger;
}

/* Saves op at the end of the buffer. We compare it with the last saved */
/* operation: if it undoes it, we delete both; if they can be joined,   */
/* they become one (rr, rrr or ss). The stacks end the same way.        */
void	record_op(t_ps *ps, t_op op)
{
	t_op	last;

	if (ps->ops_len > 0)
	{
		last = ps->ops[ps->ops_len - 1];
		if (inverse_of(last) == op)
		{
			ps->ops_len--;
			return ;
		}
		if (merge_of(last, op) != OP_NONE)
		{
			ps->ops[ps->ops_len - 1] = merge_of(last, op);
			return ;
		}
	}
	if (ps->ops_len == ps->ops_cap)
		grow(ps);
	ps->ops[ps->ops_len++] = op;
}
