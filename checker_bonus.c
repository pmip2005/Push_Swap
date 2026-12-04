/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   checker_bonus.c                                    :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/12/04 01:08:32 by debento           #+#    #+#             */
/*   Updated: 2026/12/04 01:08:32 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "checker_bonus.h"

/* Frees both stacks and prints msg on fd. Returns 1 for an error (fd 2), */
/* else 0.                                                                */
static int	finish(t_stack *a, t_stack *b, const char *msg, int fd)
{
	stack_clear(a);
	stack_clear(b);
	ft_putstr_fd(msg, fd);
	if (fd == 2)
		return (1);
	return (0);
}

/* Reads all operation lines from stdin and does them on the stacks.     */
/* Returns 0 when the input ends well, -1 on a bad line.                 */
static int	run_ops(t_stack *a, t_stack *b)
{
	char	line[5];
	int		status;
	t_op	op;

	status = read_line(line);
	while (status == 1)
	{
		op = parse_op(line);
		if (op == OP_NONE)
			return (-1);
		apply_op(a, b, op);
		status = read_line(line);
	}
	return (status);
}

/* Checker (bonus):                                                       */
/* 1. reads the numbers like push_swap (no arguments: prints nothing);    */
/* 2. reads the operations from stdin, one per line, and does them;       */
/* 3. prints OK if A is sorted and B is empty, else KO.                   */
/* Bad numbers or a bad operation line: "Error" on stderr.                */
int	main(int argc, char **argv)
{
	t_stack	a;
	t_stack	b;

	stack_init(&a);
	stack_init(&b);
	if (argc < 2)
		return (0);
	if (!parse_arguments(&a, argc, argv))
		return (finish(&a, &b, "Error\n", 2));
	if (run_ops(&a, &b) == -1)
		return (finish(&a, &b, "Error\n", 2));
	if (stack_is_sorted(&a) && b.size == 0)
		return (finish(&a, &b, "OK\n", 1));
	return (finish(&a, &b, "KO\n", 1));
}
