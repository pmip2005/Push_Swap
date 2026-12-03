/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   ops_buffer.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/12/03 20:52:55 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 20:56:35 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Operacao que desfaz op (pa <-> pb, ra <-> rra, ...). Os swaps          */
/* desfazem-se a si proprios.                                             */
static t_op	inverse_of(t_op op)
{
	if (op == OP_PA)
		return (OP_PB);
	if (op == OP_PB)
		return (OP_PA);
	if (op == OP_RA)
		return (OP_RRA);
	if (op == OP_RRA)
		return (OP_RA);
	if (op == OP_RB)
		return (OP_RRB);
	if (op == OP_RRB)
		return (OP_RB);
	if (op == OP_RR)
		return (OP_RRR);
	if (op == OP_RRR)
		return (OP_RR);
	return (op);
}

/* Junta duas operacoes seguidas sobre stacks diferentes numa so          */
/* (ra + rb = rr, rra + rrb = rrr, sa + sb = ss). Senao devolve OP_NONE.  */
static t_op	merge_of(t_op x, t_op y)
{
	if ((x == OP_RA && y == OP_RB) || (x == OP_RB && y == OP_RA))
		return (OP_RR);
	if ((x == OP_RRA && y == OP_RRB) || (x == OP_RRB && y == OP_RRA))
		return (OP_RRR);
	if ((x == OP_SA && y == OP_SB) || (x == OP_SB && y == OP_SA))
		return (OP_SS);
	return (OP_NONE);
}

/* Duplica a capacidade do buffer. Se o malloc falhar, liberta tudo,      */
/* escreve "Error" e termina, porque a saida ficaria incompleta.          */
static void	grow(t_ps *ps)
{
	t_op	*bigger;
	int		i;

	if (ps->ops_cap == 0)
		ps->ops_cap = 1024;
	else
		ps->ops_cap *= 2;
	bigger = malloc(sizeof(t_op) * ps->ops_cap);
	if (!bigger)
	{
		free_all(ps);
		ft_putstr_fd("Error\n", 2);
		exit(1);
	}
	i = -1;
	while (++i < ps->ops_len)
		bigger[i] = ps->ops[i];
	free(ps->ops);
	ps->ops = bigger;
}

/* Regista op no fim do buffer. Comparando com a ultima operacao          */
/* registada: se a desfizer, apagam-se as duas; se puder juntar-se a ela, */
/* passam a ser uma so (rr, rrr ou ss). O resultado nas stacks e igual.   */
void	record_op(t_ps *ps, t_op op)
{
	t_op	last;

	if (ps->ops_len > 0)
	{
		last = ps->ops[ps->ops_len - 1];
		if (inverse_of(last) == op)
		{
			ps->ops_len--;
			return ;
		}
		if (merge_of(last, op) != OP_NONE)
		{
			ps->ops[ps->ops_len - 1] = merge_of(last, op);
			return ;
		}
	}
	if (ps->ops_len == ps->ops_cap)
		grow(ps);
	ps->ops[ps->ops_len++] = op;
}

/* Liberta as duas stacks e o buffer de operacoes. */
void	free_all(t_ps *ps)
{
	stack_clear(&ps->a);
	stack_clear(&ps->b);
	free(ps->ops);
	ps->ops = NULL;
	ps->ops_len = 0;
	ps->ops_cap = 0;
}
