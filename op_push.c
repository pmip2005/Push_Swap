/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   op_push.c                                          :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/17 16:16:47 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* pa: moves the top of B to the top of A. Does nothing if B is empty. */
void	op_pa(t_ps *ps)
{
	if (!ps->b.size)
		return ;
	stack_send(&ps->b, &ps->a);
	record_op(ps, OP_PA);
}

/* pb: moves the top of A to the top of B. Does nothing if A is empty. */
void	op_pb(t_ps *ps)
{
	if (!ps->a.size)
		return ;
	stack_send(&ps->a, &ps->b);
	record_op(ps, OP_PB);
}
