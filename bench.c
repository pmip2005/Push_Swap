/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   bench.c                                            :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/12/03 20:08:02 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Name of the strategy we asked for (the flag, or Adaptive by default). */
static const char	*strategy_name(t_strategy strategy)
{
	if (strategy == SIMPLE)
		return ("Simple");
	if (strategy == MEDIUM)
		return ("Medium");
	if (strategy == COMPLEX)
		return ("Complex");
	return ("Adaptive");
}

/* Complexity class of the method we really used. */
static const char	*regime_complexity(t_strategy regime)
{
	if (regime == SIMPLE)
		return ("O(n^2)");
	if (regime == MEDIUM)
		return ("O(n√n)");
	return ("O(n log n)");
}

/* Prints the disorder in percent with two decimals, rounded: */
/* hundredths = round(mistakes * 10000 / pairs).              */
static void	print_disorder(t_stats *stats)
{
	long long	hundredths;

	hundredths = 0;
	if (stats->pairs)
		hundredths = (stats->mistakes * 20000 + stats->pairs)
			/ (2 * stats->pairs);
	ft_putnbr_fd(hundredths / 100, 2);
	ft_putstr_fd(".", 2);
	if (hundredths % 100 < 10)
		ft_putstr_fd("0", 2);
	ft_putnbr_fd(hundredths % 100, 2);
	ft_putstr_fd("%\n", 2);
}

/* Total number of printed operations. */
static int	total_ops(t_stats *stats)
{
	int	total;
	int	op;

	total = 0;
	op = 0;
	while (op < OP_COUNT)
		total += stats->count[op++];
	return (total);
}

/* The --bench output, all on stderr, after sorting: disorder, */
/* strategy and class, total and the count of each operation.  */
void	print_bench(t_ps *ps)
{
	int	op;

	ft_putstr_fd("[bench] disorder: ", 2);
	print_disorder(&ps->stats);
	ft_putstr_fd("[bench] strategy: ", 2);
	ft_putstr_fd(strategy_name(ps->strategy), 2);
	ft_putstr_fd(" / ", 2);
	ft_putstr_fd(regime_complexity(ps->regime), 2);
	ft_putstr_fd("\n[bench] total_ops: ", 2);
	ft_putnbr_fd(total_ops(&ps->stats), 2);
	op = 0;
	while (op < OP_COUNT)
	{
		if (op == OP_SA || op == OP_RA)
			ft_putstr_fd("\n[bench]", 2);
		ft_putstr_fd(" ", 2);
		ft_putstr_fd(op_name(op), 2);
		ft_putstr_fd(": ", 2);
		ft_putnbr_fd(ps->stats.count[op], 2);
		op++;
	}
	ft_putstr_fd("\n", 2);
}
