/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   op_rotate.c                                        :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/17 16:26:25 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 20:56:35 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* ra: o primeiro elemento de A passa a ser o ultimo. */
void	op_ra(t_ps *ps)
{
	if (ps->a.size < 2)
		return ;
	stack_rotate(&ps->a);
	record_op(ps, OP_RA);
}

/* rb: o primeiro elemento de B passa a ser o ultimo. */
void	op_rb(t_ps *ps)
{
	if (ps->b.size < 2)
		return ;
	stack_rotate(&ps->b);
	record_op(ps, OP_RB);
}

/* rr: ra e rb ao mesmo tempo. */
void	op_rr(t_ps *ps)
{
	if (ps->a.size < 2 && ps->b.size < 2)
		return ;
	stack_rotate(&ps->a);
	stack_rotate(&ps->b);
	record_op(ps, OP_RR);
}
