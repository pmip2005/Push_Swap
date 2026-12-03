/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   main.c                                             :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/19 00:32:47 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 20:56:35 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Le as flags, valida os numeros, mede a desordem antes de qualquer      */
/* operacao, ordena, escreve as operacoes e, com --bench, mostra as       */
/* metricas no stderr.                                                    */
int	main(int argc, char **argv)
{
	t_ps	ps;

	ps = (t_ps){0};
	stack_init(&ps.a);
	stack_init(&ps.b);
	ps.strategy = ADAPTIVE;
	read_flags(&argc, &argv, &ps);
	if (!parse_arguments(&ps.a, argc, argv))
		return (ft_putstr_fd("Error\n", 2), 1);
	if (ps.a.size == 0)
		return (0);
	measure_disorder(&ps);
	sort_stack(&ps);
	flush_ops(&ps);
	if (ps.bench)
		print_bench(&ps);
	free_all(&ps);
	return (0);
}
