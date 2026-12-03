/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   sort_utils.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/18 22:10:01 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 21:09:58 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Atribui a cada no o seu rank: quantos valores de A sao menores.        */
/* Depois disto os valores passam a ser 0..n-1 sem buracos.               */
void	assign_indices(t_stack *a)
{
	t_node	*current;
	t_node	*scan;

	current = a->top;
	while (current)
	{
		current->index = 0;
		scan = a->top;
		while (scan)
		{
			if (scan->value < current->value)
				current->index++;
			scan = scan->below;
		}
		current = current->below;
	}
}

/* Rodar para cima (ra/rb) e mais barato que rodar para baixo? */
int	forward_is_cheaper(int position, int size)
{
	return (position < size - position);
}

/* Posicao de target a contar do topo (0 = topo), ou -1 se nao existir. */
static int	node_position(t_stack *s, t_node *target)
{
	t_node	*scan;
	int		pos;

	pos = 0;
	scan = s->top;
	while (scan && scan != target)
	{
		pos++;
		scan = scan->below;
	}
	if (!scan)
		return (-1);
	return (pos);
}

/* Leva target ao topo da stack indicada ('a' ou 'b') pelo lado mais      */
/* curto. Nao faz nada se target nao pertencer a essa stack.              */
void	bring_to_top(t_ps *ps, t_node *target, char stack)
{
	t_stack	*s;
	int		pos;
	void	(*rotate)(t_ps *);

	s = &ps->a;
	if (stack == 'b')
		s = &ps->b;
	pos = node_position(s, target);
	if (pos < 0)
		return ;
	rotate = op_rra;
	if (stack == 'b')
		rotate = op_rrb;
	if (forward_is_cheaper(pos, s->size) && stack == 'a')
		rotate = op_ra;
	else if (forward_is_cheaper(pos, s->size))
		rotate = op_rb;
	while (s->top != target)
		rotate(ps);
}
