/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   strategy.c                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/12/03 20:08:02 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Regime of the adaptive mode, from the measured disorder:           */
/*   disorder < 0.2        -> SIMPLE  (O(n^2))                        */
/*   0.2 <= disorder < 0.5 -> MEDIUM  (O(n sqrt n))                   */
/*   disorder >= 0.5       -> COMPLEX (O(n log n))                    */
/* We compare with integers (mistakes * 5 < pairs <=> disorder < 0.2) */
/* so there are no rounding errors near the limits.                   */
static t_strategy	disorder_regime(t_stats *stats)
{
	if (stats->mistakes == 0 || stats->mistakes * 5 < stats->pairs)
		return (SIMPLE);
	if (stats->mistakes * 2 < stats->pairs)
		return (MEDIUM);
	return (COMPLEX);
}

/* Runs the chosen strategy. In adaptive mode, up to 5 elements always */
/* use the small-case sort (constant cost) and, before it chooses the  */
/* regime, it solves the easy shapes at once (sort_shape, O(n)): a     */
/* rotated sorted list or a list from big to small.                    */
void	sort_stack(t_ps *ps)
{
	ps->regime = ps->strategy;
	if (ps->strategy == ADAPTIVE)
		ps->regime = disorder_regime(&ps->stats);
	if (stack_is_sorted(&ps->a))
		return ;
	if (ps->strategy == ADAPTIVE && ps->a.size <= 5)
		sort_five(ps);
	else if (ps->strategy == ADAPTIVE && sort_shape(ps))
		return ;
	else if (ps->regime == SIMPLE)
		simple_sort(ps);
	else if (ps->regime == MEDIUM)
		chunk_sort(ps);
	else
		quick_sort(ps);
}
