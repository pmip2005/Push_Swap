/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   stack_basic.c                                      :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/15 21:36:03 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 20:56:35 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Deixa a stack vazia, sem nos. */
void	stack_init(t_stack *stack)
{
	stack->top = NULL;
	stack->bottom = NULL;
	stack->size = 0;
}

/* Coloca node no topo da stack. */
void	stack_push(t_stack *stack, t_node *node)
{
	node->below = stack->top;
	node->above = NULL;
	if (stack->top)
		stack->top->above = node;
	else
		stack->bottom = node;
	stack->top = node;
	stack->size++;
}

/* Retira e devolve o no do topo, ou NULL se a stack estiver vazia. */
t_node	*stack_pop(t_stack *stack)
{
	t_node	*popped;

	if (stack->size == 0)
		return (NULL);
	popped = stack->top;
	stack->top = stack->top->below;
	if (stack->top)
		stack->top->above = NULL;
	else
		stack->bottom = NULL;
	stack->size--;
	popped->above = NULL;
	popped->below = NULL;
	return (popped);
}

/* Passa o topo de source para o topo de destination (base de pa/pb). */
void	stack_send(t_stack *source, t_stack *destination)
{
	t_node	*to_send;

	to_send = stack_pop(source);
	if (!to_send)
		return ;
	stack_push(destination, to_send);
}

/* Troca os dois primeiros nos (base de sa/sb). */
void	stack_swap(t_stack *stack)
{
	t_node	*first;
	t_node	*second;

	if (stack->size < 2)
		return ;
	first = stack_pop(stack);
	second = stack_pop(stack);
	stack_push(stack, first);
	stack_push(stack, second);
}
