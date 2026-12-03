/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   disorder.c                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/12/03 20:08:02 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 20:56:35 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Conta os pares (i, j), com i acima de j, em que A[i] > A[j]. */
static long long	count_mistakes(t_stack *a)
{
	t_node		*first;
	t_node		*second;
	long long	mistakes;

	mistakes = 0;
	first = a->top;
	while (first)
	{
		second = first->below;
		while (second)
		{
			mistakes += (first->value > second->value);
			second = second->below;
		}
		first = first->below;
	}
	return (mistakes);
}

/* Guarda mistakes e total_pairs; disorder = mistakes / total_pairs.     */
/* Tem de ser chamada antes de qualquer operacao.                        */
void	measure_disorder(t_ps *ps)
{
	ps->stats.mistakes = count_mistakes(&ps->a);
	ps->stats.pairs = (long long)ps->a.size * (ps->a.size - 1) / 2;
}
