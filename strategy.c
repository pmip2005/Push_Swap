/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   strategy.c                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/12/03 20:08:02 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 20:56:35 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Regime do modo adaptativo segundo a desordem medida:                   */
/*   disorder < 0.2        -> SIMPLE  (O(n^2))                            */
/*   0.2 <= disorder < 0.5 -> MEDIUM  (O(n sqrt n))                       */
/*   disorder >= 0.5       -> COMPLEX (O(n log n))                        */
/* Compara em inteiros (mistakes * 5 < pairs <=> disorder < 0.2) para    */
/* evitar erros de arredondamento junto aos limites.                     */
static t_strategy	disorder_regime(t_stats *stats)
{
	if (stats->mistakes == 0 || stats->mistakes * 5 < stats->pairs)
		return (SIMPLE);
	if (stats->mistakes * 2 < stats->pairs)
		return (MEDIUM);
	return (COMPLEX);
}

/* Executa a estrategia pedida. No modo adaptativo, ate 5 elementos usa   */
/* sempre a ordenacao de casos pequenos (custo constante).                */
void	sort_stack(t_ps *ps)
{
	ps->regime = ps->strategy;
	if (ps->strategy == ADAPTIVE)
		ps->regime = disorder_regime(&ps->stats);
	if (stack_is_sorted(&ps->a))
		return ;
	if (ps->strategy == ADAPTIVE && ps->a.size <= 5)
		simple_sort(ps);
	else if (ps->regime == SIMPLE)
		simple_sort(ps);
	else if (ps->regime == MEDIUM)
		chunk_sort(ps);
	else
		quick_sort(ps);
}
