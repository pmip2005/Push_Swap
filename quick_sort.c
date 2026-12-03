/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   quick_sort.c                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/19 18:34:30 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 21:09:58 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Um bloco no fundo de uma stack que so tem esse bloco tambem esta no    */
/* topo; tratar como topo poupa as rotacoes rra/rrb.                      */
static void	normalize(t_ps *ps, t_chunk *chunk)
{
	if (chunk->loc == BOTTOM_A && ps->a.size == chunk->size)
		chunk->loc = TOP_A;
	else if (chunk->loc == BOTTOM_B && ps->b.size == chunk->size)
		chunk->loc = TOP_B;
}

/* Caso base (bloco com 0, 1 ou 2 elementos): leva-os para o topo de A    */
/* e, se forem 2 e estiverem trocados, faz sa.                            */
static void	sort_tiny(t_ps *ps, t_chunk *chunk)
{
	int	i;

	i = 0;
	while (chunk->loc != TOP_A && i++ < chunk->size)
		move_node(ps, chunk->loc, TOP_A);
	if (chunk->size == 2 && ps->a.top->index > ps->a.top->below->index)
		op_sa(ps);
}

/* Ordena o bloco e deixa-o no topo de A, por cima do que ja esta         */
/* ordenado. Divide-o em tres partes e ordena primeiro a dos maiores,     */
/* depois a do meio e por fim a dos menores, cada uma por cima da outra.  */
static void	sort_chunk(t_ps *ps, t_chunk *chunk)
{
	t_chunk	parts[3];

	normalize(ps, chunk);
	if (chunk->size <= 2)
	{
		sort_tiny(ps, chunk);
		return ;
	}
	split_chunk(ps, chunk, parts);
	sort_chunk(ps, &parts[0]);
	sort_chunk(ps, &parts[1]);
	sort_chunk(ps, &parts[2]);
}

/* Complex O(n log n) - quick sort com 3 partes e 4 locais:               */
/* cada bloco esta no topo ou no fundo de A ou de B. Com dois pivos       */
/* (ranks a 1/3 e 2/3 do bloco), cada elemento e movido para um de tres   */
/* outros locais com no maximo 3 operacoes. Cada nivel da recursao custa  */
/* O(n) e o tamanho dos blocos divide-se por 3 a cada nivel, logo ha      */
/* log3(n) niveis. Total: O(n log n) operacoes.                           */
void	quick_sort(t_ps *ps)
{
	t_chunk	all;

	if (ps->a.size <= 3)
		sort_small(ps);
	else
	{
		assign_indices(&ps->a);
		all.loc = TOP_A;
		all.size = ps->a.size;
		all.lo = 0;
		sort_chunk(ps, &all);
	}
}
