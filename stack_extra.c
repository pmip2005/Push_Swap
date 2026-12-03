/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   stack_extra.c                                      :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/15 21:36:03 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 20:56:35 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Coloca node no fundo da stack (usado pelo parsing, em ordem). */
void	stack_push_bottom(t_stack *stack, t_node *node)
{
	node->below = NULL;
	node->above = stack->bottom;
	if (stack->bottom)
		stack->bottom->below = node;
	else
		stack->top = node;
	stack->bottom = node;
	stack->size++;
}

/* Retira e devolve o no do fundo, ou NULL se a stack estiver vazia. */
t_node	*stack_pop_bottom(t_stack *stack)
{
	t_node	*popped;

	if (stack->size == 0)
		return (NULL);
	popped = stack->bottom;
	stack->bottom = stack->bottom->above;
	if (stack->bottom)
		stack->bottom->below = NULL;
	else
		stack->top = NULL;
	stack->size--;
	popped->above = NULL;
	popped->below = NULL;
	return (popped);
}

/* O primeiro passa a ser o ultimo (base de ra/rb). */
void	stack_rotate(t_stack *stack)
{
	if (stack->size < 2)
		return ;
	stack_push_bottom(stack, stack_pop(stack));
}

/* O ultimo passa a ser o primeiro (base de rra/rrb). */
void	stack_reverse_rotate(t_stack *stack)
{
	if (stack->size < 2)
		return ;
	stack_push(stack, stack_pop_bottom(stack));
}

/* Liberta todos os nos da stack. */
void	stack_clear(t_stack *stack)
{
	while (stack->size)
		free(stack_pop(stack));
}
