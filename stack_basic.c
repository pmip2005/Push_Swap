/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   stack_basic.c                                      :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/15 21:36:03 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Makes the stack empty, with no nodes. */
void	stack_init(t_stack *stack)
{
	stack->top = NULL;
	stack->bottom = NULL;
	stack->size = 0;
}

/* Puts node on top of the stack. */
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

/* Takes out the top node and returns it, or NULL if the stack is empty. */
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

/* Moves the top of source to the top of destination (used by pa/pb). */
void	stack_send(t_stack *source, t_stack *destination)
{
	t_node	*to_send;

	to_send = stack_pop(source);
	if (!to_send)
		return ;
	stack_push(destination, to_send);
}

/* Swaps the first two nodes (used by sa/sb). */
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
