/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   checker_bonus.h                                    :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/12/04 01:08:32 by debento           #+#    #+#             */
/*   Updated: 2026/12/04 01:08:32 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#ifndef CHECKER_BONUS_H
# define CHECKER_BONUS_H

# include "push_swap.h"

/* Checker (bonus): read_op_bonus.c, apply_op_bonus.c, checker_bonus.c */
int		read_line(char *line);
t_op	parse_op(const char *line);
void	apply_op(t_stack *a, t_stack *b, t_op op);

#endif
