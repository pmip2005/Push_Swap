/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   quick_split.c                                      :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/19 18:34:30 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 20:56:35 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Para onde vai cada parte (0 = maiores, 1 = meio, 2 = menores),         */
/* conforme o local do bloco. Os maiores vao sempre para A e os menores   */
/* sempre para B, para serem os ultimos a voltar:                         */
/*   TOP_A    -> BOTTOM_A, TOP_B,    BOTTOM_B                             */
/*   BOTTOM_A -> TOP_A,    TOP_B,    BOTTOM_B                             */
/*   TOP_B    -> TOP_A,    BOTTOM_A, BOTTOM_B                             */
/*   BOTTOM_B -> TOP_A,    BOTTOM_A, TOP_B                                */
static void	destinations(t_loc loc, t_loc dest[3])
{
	dest[0] = TOP_A;
	if (loc == TOP_A)
		dest[0] = BOTTOM_A;
	dest[1] = BOTTOM_A;
	if (loc == TOP_A || loc == BOTTOM_A)
		dest[1] = TOP_B;
	dest[2] = BOTTOM_B;
	if (loc == BOTTOM_B)
		dest[2] = TOP_B;
}

/* Inicia uma parte vazia no local loc, com o primeiro rank lo. */
static void	init_part(t_chunk *part, t_loc loc, int lo)
{
	part->loc = loc;
	part->size = 0;
	part->lo = lo;
}

/* Divide o bloco em tres partes pelos pivos (ranks a 1/3 e 2/3):         */
/* parts[0] = [high, fim), parts[1] = [low, high), parts[2] = [lo, low).  */
void	split_chunk(t_ps *ps, t_chunk *chunk, t_chunk parts[3])
{
	t_loc	dest[3];
	int		low;
	int		high;
	int		part;
	int		i;

	destinations(chunk->loc, dest);
	low = chunk->lo + chunk->size / 3;
	high = chunk->lo + 2 * chunk->size / 3;
	init_part(&parts[0], dest[0], high);
	init_part(&parts[1], dest[1], low);
	init_part(&parts[2], dest[2], chunk->lo);
	i = 0;
	while (i++ < chunk->size)
	{
		part = 2;
		if (node_at(ps, chunk->loc)->index >= high)
			part = 0;
		else if (node_at(ps, chunk->loc)->index >= low)
			part = 1;
		move_node(ps, chunk->loc, dest[part]);
		parts[part].size++;
	}
}
