/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   apply_op_bonus.c                                   :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/12/04 01:08:32 by debento           #+#    #+#             */
/*   Updated: 2026/12/04 01:08:32 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "checker_bonus.h"

/* Does one operation on the stacks, without printing anything.          */
/* The stack functions already do nothing when a move is not possible    */
/* (swap with less than two, push from an empty stack, ...).             */
void	apply_op(t_stack *a, t_stack *b, t_op op)
{
	if (op == OP_SA || op == OP_SS)
		stack_swap(a);
	if (op == OP_SB || op == OP_SS)
		stack_swap(b);
	if (op == OP_PA)
		stack_send(b, a);
	if (op == OP_PB)
		stack_send(a, b);
	if (op == OP_RA || op == OP_RR)
		stack_rotate(a);
	if (op == OP_RB || op == OP_RR)
		stack_rotate(b);
	if (op == OP_RRA || op == OP_RRR)
		stack_reverse_rotate(a);
	if (op == OP_RRB || op == OP_RRR)
		stack_reverse_rotate(b);
}
