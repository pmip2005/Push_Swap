/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   op_push.c                                          :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/17 16:16:47 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 20:56:35 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* pa: passa o topo de B para o topo de A. Nao faz nada se B estiver vazia. */
void	op_pa(t_ps *ps)
{
	if (!ps->b.size)
		return ;
	stack_send(&ps->b, &ps->a);
	record_op(ps, OP_PA);
}

/* pb: passa o topo de A para o topo de B. Nao faz nada se A estiver vazia. */
void	op_pb(t_ps *ps)
{
	if (!ps->a.size)
		return ;
	stack_send(&ps->a, &ps->b);
	record_op(ps, OP_PB);
}
