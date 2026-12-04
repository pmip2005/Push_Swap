/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   ops_output.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/12/03 20:52:55 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Name of the operation, as we print it on stdout. */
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

/* Prints all operations of the buffer on stdout, one per line, and */
/* counts how many times we print each one (for --bench).           */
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

/* No memory: frees everything, prints "Error" and stops. */
void	exit_error(t_ps *ps)
{
	free_all(ps);
	ft_putstr_fd("Error\n", 2);
	exit(1);
}

/* Frees both stacks and the operation buffer. */
void	free_all(t_ps *ps)
{
	stack_clear(&ps->a);
	stack_clear(&ps->b);
	free(ps->ops);
	ps->ops = NULL;
	ps->ops_len = 0;
	ps->ops_cap = 0;
}
