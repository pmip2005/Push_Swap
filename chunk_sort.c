/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   chunk_sort.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/19 18:34:30 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Width of the window: about 1.5 * sqrt(n). We chose 1.5 after tests */
/* with 100 and 500 numbers.                                          */
static int	window_width(int size)
{
	int	root;

	root = 1;
	while ((long long)root * root < size)
		root++;
	return (root + root / 2);
}

/* Sends all of A to B with a sliding window of ranks.                     */
/* pushed = how many we already sent. We look at the top of A:             */
/*   rank <= pushed          -> pb and rb (small: goes to the bottom of B) */
/*   rank <= pushed + width  -> pb        (in the window: stays on top)    */
/*   bigger rank             -> ra        (too early: we take it later)    */
/* So B is almost sorted: the biggest numbers are near the top.            */
static void	push_window(t_ps *ps, int width)
{
	int	pushed;

	pushed = 0;
	while (ps->a.size)
	{
		if (ps->a.top->index <= pushed)
		{
			op_pb(ps);
			op_rb(ps);
			pushed++;
		}
		else if (ps->a.top->index <= pushed + width)
		{
			op_pb(ps);
			pushed++;
		}
		else
			op_ra(ps);
	}
}

/* Medium O(n sqrt n) - chunk sort with a sliding window:               */
/* 1. send everything to B with push_window, so B is almost sorted;     */
/* 2. always move the biggest of B back to A (pull_max).                */
/* Each full turn of A (<= n ra) sends at least width numbers, so there */
/* are at most n / width = O(sqrt n) turns: O(n sqrt n) ra.             */
/* In B the biggest is always O(width) places from the top or the       */
/* bottom, so moving all back costs O(n sqrt n). Total: O(n sqrt n).    */
void	chunk_sort(t_ps *ps)
{
	if (ps->a.size <= 3)
	{
		sort_small(ps);
		return ;
	}
	assign_indices(&ps->a);
	push_window(ps, window_width(ps->a.size));
	while (ps->b.size)
		pull_max(ps);
}
