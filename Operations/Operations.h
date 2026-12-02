/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   Operations.h                                       :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026-11-15 22:41:46 by ppoco             #+#    #+#             */
/*   Updated: 2026-11-15 22:41:46 by ppoco            ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#ifndef OPERATIONS_H
# define OPERATIONS_H

# include "../Stack Structure/StackStruct.h"
# include "../Bench/Bench.h"
# include <unistd.h>

void	op_sa(t_stack *a, t_stats *stats);
void	op_sb(t_stack *b, t_stats *stats);
void	op_ss(t_stack *a, t_stack *b, t_stats *stats);
void	op_pa(t_stack *a, t_stack *b, t_stats *stats);
void	op_pb(t_stack *a, t_stack *b, t_stats *stats);
void	op_ra(t_stack *a, t_stats *stats);
void	op_rb(t_stack *b, t_stats *stats);
void	op_rr(t_stack *a, t_stack *b, t_stats *stats);
void	op_rra(t_stack *a, t_stats *stats);
void	op_rrb(t_stack *b, t_stats *stats);
void	op_rrr(t_stack *a, t_stack *b, t_stats *stats);

#endif
