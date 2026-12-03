/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   stack_checks.c                                     :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/15 21:36:03 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 20:56:35 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Devolve 1 se os valores estiverem em ordem crescente do topo ao fundo. */
int	stack_is_sorted(t_stack *stack)
{
	t_node	*current;

	if (stack->size <= 1)
		return (1);
	current = stack->top;
	while (current->below)
	{
		if (current->value > current->below->value)
			return (0);
		current = current->below;
	}
	return (1);
}

/* Devolve 1 se value ja existir na stack (deteta duplicados). */
int	stack_contains(t_stack *stack, int value)
{
	t_node	*current;

	current = stack->top;
	while (current)
	{
		if (current->value == value)
			return (1);
		current = current->below;
	}
	return (0);
}

/* Cria um no isolado com value; o rank fica por atribuir (-1). */
t_node	*node_new(int value)
{
	t_node	*node;

	node = malloc(sizeof(t_node));
	if (!node)
		return (NULL);
	node->value = value;
	node->index = -1;
	node->above = NULL;
	node->below = NULL;
	return (node);
}
