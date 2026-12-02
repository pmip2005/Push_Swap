/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   Rotate.c                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026-11-17 16:26:25 by ppoco             #+#    #+#             */
/*   Updated: 2026-11-17 16:26:25 by ppoco            ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "Operations.h"

void	op_ra(t_stack *a, t_stats *stats)
{
	if (a->size < 2)
		return ;
	stack_rotate(a);
	stats->ra++;
	write (1, "ra\n", 3);
}

void	op_rb(t_stack *b, t_stats *stats)
{
	if (b->size < 2)
		return ;
	stack_rotate(b);
	stats->rb++;
	write (1, "rb\n", 3);
}

void	op_rr(t_stack *a, t_stack *b, t_stats *stats)
{
	if (a->size < 2 && b->size < 2)
		return ;
	stack_rotate(a);
	stack_rotate(b);
	stats->rr++;
	write(1, "rr\n", 3);
}
