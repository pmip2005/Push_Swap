/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   chunk_sort.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/19 18:34:30 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 21:09:58 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Largura da janela: cerca de 1.5 * sqrt(n). O fator 1.5 foi escolhido   */
/* por medicao com 100 e 500 numeros.                                     */
static int	window_width(int size)
{
	int	root;

	root = 1;
	while ((long long)root * root < size)
		root++;
	return (root + root / 2);
}

/* Envia A inteira para B com uma janela deslizante de ranks.             */
/* pushed = quantos ja foram enviados. Olhando para o topo de A:          */
/*   rank <= pushed          -> pb e rb (pequeno: vai para o fundo de B)  */
/*   rank <= pushed + width  -> pb      (dentro da janela: fica no topo)  */
/*   rank maior              -> ra      (ainda e cedo: fica para depois)  */
/* Assim B fica quase ordenada: os maiores perto do topo.                 */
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

/* Medium O(n sqrt n) - chunk sort com janela deslizante:                 */
/* 1. envia tudo para B com push_window, deixando B quase ordenada;       */
/* 2. devolve sempre o maior de B para A (pull_max).                      */
/* Cada volta completa de A (<= n ra) envia pelo menos width elementos,   */
/* logo ha no maximo n / width = O(sqrt n) voltas: O(n sqrt n) ra.        */
/* Em B, o maior esta sempre a O(width) posicoes do topo ou do fundo,     */
/* logo devolver tudo custa O(n sqrt n). Total: O(n sqrt n).              */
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
