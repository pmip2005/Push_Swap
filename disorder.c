/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   disorder.c                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/12/03 20:08:02 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Counts the pairs (i, j), with i above j, where A[i] > A[j]. */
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

/* Saves mistakes and total_pairs; disorder = mistakes / total_pairs. */
/* We must call it before any operation.                              */
void	measure_disorder(t_ps *ps)
{
	ps->stats.mistakes = count_mistakes(&ps->a);
	ps->stats.pairs = (long long)ps->a.size * (ps->a.size - 1) / 2;
}
