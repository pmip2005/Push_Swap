/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   op_swap.c                                          :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/15 22:41:50 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 20:56:35 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* sa: troca os dois primeiros de A. Nao faz nada com menos de dois. */
void	op_sa(t_ps *ps)
{
	if (ps->a.size < 2)
		return ;
	stack_swap(&ps->a);
	record_op(ps, OP_SA);
}

/* sb: troca os dois primeiros de B. Nao faz nada com menos de dois. */
void	op_sb(t_ps *ps)
{
	if (ps->b.size < 2)
		return ;
	stack_swap(&ps->b);
	record_op(ps, OP_SB);
}

/* ss: sa e sb ao mesmo tempo. */
void	op_ss(t_ps *ps)
{
	if (ps->a.size < 2 && ps->b.size < 2)
		return ;
	stack_swap(&ps->a);
	stack_swap(&ps->b);
	record_op(ps, OP_SS);
}
