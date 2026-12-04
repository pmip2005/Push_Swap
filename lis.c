/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   lis.c                                              :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/12/03 21:44:46 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* For each position i: len[i] = length of the longest increasing list */
/* that ends at i; prev[i] = the position before i in that list (-1 if */
/* i is the first). Classic dynamic programming, O(n^2) comparisons.   */
static void	lis_lengths(int *rank, int *len, int *prev, int n)
{
	int	i;
	int	j;

	i = -1;
	while (++i < n)
	{
		len[i] = 1;
		prev[i] = -1;
		j = -1;
		while (++j < i)
		{
			if (rank[j] < rank[i] && len[j] + 1 > len[i])
			{
				len[i] = len[j] + 1;
				prev[i] = j;
			}
		}
	}
}

/* Copies the ranks of A (from top to bottom) into rank[]. */
static void	copy_ranks(t_stack *a, int *rank)
{
	t_node	*node;
	int		i;

	i = 0;
	node = a->top;
	while (node)
	{
		rank[i++] = node->index;
		node = node->below;
	}
}

/* Follows prev[] from the end of the longest list, marks these */
/* positions with len = 0, then sets keep = 1 on those nodes.   */
static void	mark_nodes(t_stack *a, int *len, int *prev, int last)
{
	t_node	*node;
	int		i;

	while (last != -1)
	{
		len[last] = 0;
		last = prev[last];
	}
	i = 0;
	node = a->top;
	while (node)
	{
		node->keep = (len[i++] == 0);
		node = node->below;
	}
}

/* Marks (keep = 1) the longest increasing list of A: these numbers are */
/* already in the right order and never leave A. Returns its length.    */
/* The ranks must be set before.                                        */
int	mark_lis(t_ps *ps)
{
	int	*buf;
	int	n;
	int	i;
	int	last;
	int	best;

	n = ps->a.size;
	buf = malloc(sizeof(int) * 3 * n);
	if (!buf)
		exit_error(ps);
	copy_ranks(&ps->a, buf);
	lis_lengths(buf, buf + n, buf + 2 * n, n);
	last = 0;
	i = -1;
	while (++i < n)
		if (buf[n + i] > buf[n + last])
			last = i;
	best = buf[n + last];
	mark_nodes(&ps->a, buf + n, buf + 2 * n, last);
	free(buf);
	return (best);
}
