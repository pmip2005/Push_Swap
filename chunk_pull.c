/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   chunk_pull.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/19 18:34:30 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 20:56:35 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Procura em B o no com o rank indicado. */
static t_node	*find_rank(t_stack *b, int rank)
{
	t_node	*scan;

	scan = b->top;
	while (scan && scan->index != rank)
		scan = scan->below;
	return (scan);
}

/* Menor numero de rotacoes para levar target ao topo de B. */
static int	cost_of(t_stack *b, t_node *target)
{
	t_node	*scan;
	int		pos;

	pos = 0;
	scan = b->top;
	while (scan != target)
	{
		scan = scan->below;
		pos++;
	}
	if (forward_is_cheaper(pos, b->size))
		return (pos);
	return (b->size - pos);
}

/* Devolve a A o maior rank que ainda esta em B.                          */
/* Se o segundo maior estiver bastante mais perto do topo, envia-o        */
/* primeiro, depois o maior, e corrige a ordem com um sa.                 */
void	pull_max(t_ps *ps)
{
	t_node	*big;
	t_node	*second;
	int		top_rank;

	if (!ps->b.size)
		return ;
	top_rank = ps->a.size + ps->b.size - 1;
	if (ps->a.size && ps->a.top->index <= top_rank)
		top_rank = ps->a.top->index - 1;
	big = find_rank(&ps->b, top_rank);
	second = find_rank(&ps->b, top_rank - 1);
	if (big && second
		&& cost_of(&ps->b, second) + 1 < cost_of(&ps->b, big))
	{
		bring_to_top(ps, second, 'b');
		op_pa(ps);
		bring_to_top(ps, big, 'b');
		op_pa(ps);
		op_sa(ps);
		return ;
	}
	bring_to_top(ps, big, 'b');
	op_pa(ps);
}
