/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   flags.c                                            :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/12/03 20:08:02 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 20:56:35 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Compara duas strings completas. */
static int	same_word(const char *left, const char *right)
{
	while (*left && *left == *right)
	{
		left++;
		right++;
	}
	return (*left == *right);
}

/* Traduz uma flag de estrategia; devolve -1 se nao for uma delas. */
static int	strategy_value(const char *flag)
{
	if (same_word(flag, "--simple"))
		return (SIMPLE);
	if (same_word(flag, "--medium"))
		return (MEDIUM);
	if (same_word(flag, "--complex"))
		return (COMPLEX);
	if (same_word(flag, "--adaptive"))
		return (ADAPTIVE);
	return (-1);
}

/* Consome as flags iniciais, em qualquer ordem: no maximo uma estrategia */
/* e um --bench. O primeiro argumento que nao seja uma flag aceite (ou uma */
/* flag repetida) fica para o parsing, que o rejeita com "Error".          */
void	read_flags(int *argc, char ***argv, t_ps *ps)
{
	int	has_strategy;
	int	value;

	has_strategy = 0;
	while (*argc > 1)
	{
		value = strategy_value((*argv)[1]);
		if (same_word((*argv)[1], "--bench") && !ps->bench)
			ps->bench = 1;
		else if (value >= 0 && !has_strategy)
		{
			ps->strategy = (t_strategy)value;
			has_strategy = 1;
		}
		else
			return ;
		(*argc)--;
		(*argv)++;
	}
}
