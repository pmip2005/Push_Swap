/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   ops_output.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/12/03 20:52:55 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 20:56:35 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Nome da operacao, tal como e escrito no stdout. */
const char	*op_name(t_op op)
{
	if (op == OP_SA)
		return ("sa");
	if (op == OP_SB)
		return ("sb");
	if (op == OP_SS)
		return ("ss");
	if (op == OP_PA)
		return ("pa");
	if (op == OP_PB)
		return ("pb");
	if (op == OP_RA)
		return ("ra");
	if (op == OP_RB)
		return ("rb");
	if (op == OP_RR)
		return ("rr");
	if (op == OP_RRA)
		return ("rra");
	if (op == OP_RRB)
		return ("rrb");
	return ("rrr");
}

/* Escreve no stdout todas as operacoes do buffer, uma por linha, e      */
/* conta quantas vezes aparece cada uma (para o --bench).                */
void	flush_ops(t_ps *ps)
{
	int	i;

	i = 0;
	while (i < ps->ops_len)
	{
		ft_putstr_fd(op_name(ps->ops[i]), 1);
		ft_putstr_fd("\n", 1);
		ps->stats.count[ps->ops[i]]++;
		i++;
	}
}
