/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   op_reverse_rotate.c                                :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/17 16:37:23 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 20:56:35 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* rra: o ultimo elemento de A passa a ser o primeiro. */
void	op_rra(t_ps *ps)
{
	if (ps->a.size < 2)
		return ;
	stack_reverse_rotate(&ps->a);
	record_op(ps, OP_RRA);
}

/* rrb: o ultimo elemento de B passa a ser o primeiro. */
void	op_rrb(t_ps *ps)
{
	if (ps->b.size < 2)
		return ;
	stack_reverse_rotate(&ps->b);
	record_op(ps, OP_RRB);
}

/* rrr: rra e rrb ao mesmo tempo. */
void	op_rrr(t_ps *ps)
{
	if (ps->a.size < 2 && ps->b.size < 2)
		return ;
	stack_reverse_rotate(&ps->a);
	stack_reverse_rotate(&ps->b);
	record_op(ps, OP_RRR);
}
