/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   op_reverse_rotate.c                                :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/17 16:37:23 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* rra: the last element of A becomes the first. */
void	op_rra(t_ps *ps)
{
	if (ps->a.size < 2)
		return ;
	stack_reverse_rotate(&ps->a);
	record_op(ps, OP_RRA);
}

/* rrb: the last element of B becomes the first. */
void	op_rrb(t_ps *ps)
{
	if (ps->b.size < 2)
		return ;
	stack_reverse_rotate(&ps->b);
	record_op(ps, OP_RRB);
}

/* rrr: rra and rrb at the same time. */
void	op_rrr(t_ps *ps)
{
	if (ps->a.size < 2 && ps->b.size < 2)
		return ;
	stack_reverse_rotate(&ps->a);
	stack_reverse_rotate(&ps->b);
	record_op(ps, OP_RRR);
}
