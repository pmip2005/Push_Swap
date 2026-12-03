/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   quick_move.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/12/03 20:52:55 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 20:56:35 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* No que esta no local loc. */
t_node	*node_at(t_ps *ps, t_loc loc)
{
	if (loc == TOP_A)
		return (ps->a.top);
	if (loc == BOTTOM_A)
		return (ps->a.bottom);
	if (loc == TOP_B)
		return (ps->b.top);
	return (ps->b.bottom);
}

/* Move o no do local from para o local to (from != to), em tres passos:  */
/* 1. se estiver no fundo, traz-o ao topo da sua stack (rra / rrb);       */
/* 2. se o destino for a outra stack, empurra-o para la (pb / pa);        */
/* 3. se o destino for um fundo, roda-o para la (ra / rb).                */
/* Cada movimento custa no maximo 3 operacoes.                            */
void	move_node(t_ps *ps, t_loc from, t_loc to)
{
	int	from_a;
	int	to_a;

	from_a = (from == TOP_A || from == BOTTOM_A);
	to_a = (to == TOP_A || to == BOTTOM_A);
	if (from == BOTTOM_A)
		op_rra(ps);
	else if (from == BOTTOM_B)
		op_rrb(ps);
	if (from_a && !to_a)
		op_pb(ps);
	else if (!from_a && to_a)
		op_pa(ps);
	if (to == BOTTOM_A)
		op_ra(ps);
	else if (to == BOTTOM_B)
		op_rb(ps);
}
