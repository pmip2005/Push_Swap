/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   sort_small.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/17 17:04:03 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 20:56:35 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Ordena exatamente tres valores com no maximo duas operacoes:           */
/* poe o maior no fundo e, se preciso, troca os dois de cima.             */
static void	sort_three(t_ps *ps)
{
	t_node	*largest;
	t_node	*scan;

	largest = ps->a.top;
	scan = ps->a.top;
	while (scan)
	{
		if (scan->value > largest->value)
			largest = scan;
		scan = scan->below;
	}
	if (largest == ps->a.top)
		op_ra(ps);
	else if (largest != ps->a.bottom)
		op_rra(ps);
	if (ps->a.top->value > ps->a.top->below->value)
		op_sa(ps);
}

/* Ordena A quando tem no maximo tres elementos. */
void	sort_small(t_ps *ps)
{
	if (stack_is_sorted(&ps->a))
		return ;
	if (ps->a.size == 2)
		op_sa(ps);
	else if (ps->a.size == 3)
		sort_three(ps);
}

/* Devolve o no com o menor valor de A. */
static t_node	*find_min(t_stack *a)
{
	t_node	*smallest;
	t_node	*scan;

	smallest = a->top;
	scan = a->top;
	while (scan)
	{
		if (scan->value < smallest->value)
			smallest = scan;
		scan = scan->below;
	}
	return (smallest);
}

/* Simple O(n^2) - extracao do minimo (selection sort):                   */
/* enquanto A tiver mais de 3 elementos e nao estiver ordenada, leva o    */
/* minimo ao topo pelo caminho mais curto (<= n/2 rotacoes) e envia-o     */
/* para B. Ordena os restantes e devolve tudo com pa.                     */
/* Custo: n * (n/2 + 1) + n operacoes no pior caso -> O(n^2).             */
void	simple_sort(t_ps *ps)
{
	while (ps->a.size > 3 && !stack_is_sorted(&ps->a))
	{
		bring_to_top(ps, find_min(&ps->a), 'a');
		op_pb(ps);
	}
	sort_small(ps);
	while (ps->b.size)
		op_pa(ps);
}
