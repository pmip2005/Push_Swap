/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   op_rotate.c                                        :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/17 16:26:25 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* ra: the first element of A becomes the last. */
void	op_ra(t_ps *ps)
{
	if (ps->a.size < 2)
		return ;
	stack_rotate(&ps->a);
	record_op(ps, OP_RA);
}

/* rb: the first element of B becomes the last. */
void	op_rb(t_ps *ps)
{
	if (ps->b.size < 2)
		return ;
	stack_rotate(&ps->b);
	record_op(ps, OP_RB);
}

/* rr: ra and rb at the same time. */
void	op_rr(t_ps *ps)
{
	if (ps->a.size < 2 && ps->b.size < 2)
		return ;
	stack_rotate(&ps->a);
	stack_rotate(&ps->b);
	record_op(ps, OP_RR);
}
