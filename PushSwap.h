/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   PushSwap.h                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026-11-19 00:49:28 by ppoco             #+#    #+#             */
/*   Updated: 2026-11-19 00:49:28 by ppoco            ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#ifndef PUSHSWAP_H
# define PUSHSWAP_H

# include "Bench/Bench.h"
# include "Parsing/Parsing.h"
# include "Sorting/Sorting.h"

typedef enum e_strategy
{
	ADAPTIVE,
	SIMPLE,
	MEDIUM,
	COMPLEX
}	t_strategy;

void	set_disorder(t_stack *a, t_stats *stats);
t_strategy	sort_stack(t_stack *a, t_stack *b, t_strategy strategy,
		t_stats *stats);
void	print_bench(t_stats *stats, t_strategy strategy);

#endif
