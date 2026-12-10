/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   read_op_bonus.c                                    :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/12/04 01:08:32 by debento           #+#    #+#             */
/*   Updated: 2026/12/04 01:08:32 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "checker_bonus.h"

/* Reads one line from stdin, one byte at a time, into line (at most 4  */
/* characters, so line needs 5 bytes). The '\n' is not kept.            */
/* Returns 1 if it read a line, 0 at the end of the input, and -1 on     */
/* error: line too long, read error, or a last line with no '\n'.        */
int	read_line(char *line)
{
	char	c;
	int		len;
	int		r;

	len = 0;
	r = read(0, &c, 1);
	while (r == 1 && c != '\n')
	{
		if (c == '\0')
			return (-1);
		if (len == 4)
			return (-1);
		line[len++] = c;
		r = read(0, &c, 1);
	}
	line[len] = '\0';
	if (r < 0 || (r == 0 && len > 0))
		return (-1);
	if (r == 0)
		return (0);
	return (1);
}

/* Compares two full strings. */
static int	same_text(const char *left, const char *right)
{
	while (*left && *left == *right)
	{
		left++;
		right++;
	}
	return (*left == *right);
}

/* Gives the operation code of a line ("sa", "rrb", ...).                */
/* Returns OP_NONE if the line is not one of the 11 operations.          */
t_op	parse_op(const char *line)
{
	int	op;

	op = 0;
	while (op < OP_COUNT)
	{
		if (same_text(line, op_name((t_op)op)))
			return ((t_op)op);
		op++;
	}
	return (OP_NONE);
}
