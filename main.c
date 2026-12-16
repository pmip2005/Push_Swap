/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   main.c                                             :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/19 00:32:47 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Puts every field of ps at zero by hand: "(t_ps){0}" would make the */
/* compiler call memset and memcpy, which the subject does not allow. */
static void	init_ps(t_ps *ps)
{
	int	i;

	stack_init(&ps->a);
	stack_init(&ps->b);
	ps->stats.mistakes = 0;
	ps->stats.pairs = 0;
	i = 0;
	while (i < OP_COUNT)
		ps->stats.count[i++] = 0;
	ps->strategy = ADAPTIVE;
	ps->regime = ADAPTIVE;
	ps->bench = 0;
	ps->ops = NULL;
	ps->ops_len = 0;
	ps->ops_cap = 0;
}

/* Reads the flags, checks the numbers, measures the disorder before any */
/* operation, sorts, prints the operations and, with --bench, prints     */
/* the numbers on stderr.                                                */
int	main(int argc, char **argv)
{
	t_ps	ps;

	init_ps(&ps);
	read_flags(&argc, &argv, &ps);
	if (!parse_arguments(&ps.a, argc, argv))
		return (ft_putstr_fd("Error\n", 2), 1);
	if (ps.a.size == 0)
		return (0);
	measure_disorder(&ps);
	sort_stack(&ps);
	flush_ops(&ps);
	if (ps.bench)
		print_bench(&ps);
	free_all(&ps);
	return (0);
}
