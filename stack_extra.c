/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   stack_extra.c                                      :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/15 21:36:03 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Puts node at the bottom of the stack (the parsing uses it, in order). */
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

/* Takes out the bottom node and returns it, or NULL if it is empty. */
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

/* The first becomes the last (used by ra/rb). */
void	stack_rotate(t_stack *stack)
{
	if (stack->size < 2)
		return ;
	stack_push_bottom(stack, stack_pop(stack));
}

/* The last becomes the first (used by rra/rrb). */
void	stack_reverse_rotate(t_stack *stack)
{
	if (stack->size < 2)
		return ;
	stack_push(stack, stack_pop_bottom(stack));
}

/* Frees all the nodes of the stack. */
void	stack_clear(t_stack *stack)
{
	while (stack->size)
		free(stack_pop(stack));
}
