/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   push_swap.h                                        :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: debento <debento@student.42lisboa.com>     +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/12/03 20:08:02 by debento           #+#    #+#             */
/*   Updated: 2026/12/03 21:51:44 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#ifndef PUSH_SWAP_H
# define PUSH_SWAP_H

# include <limits.h>
# include <stddef.h>
# include <stdlib.h>
# include <unistd.h>

/* One node of a list with links up and down. value is the number we got. */
/* index is its rank (0 = smallest value). keep marks the nodes that      */
/* Simple leaves in A (the longest part that is already sorted).          */
typedef struct s_node
{
	int				value;
	int				index;
	int				keep;
	struct s_node	*above;
	struct s_node	*below;
}	t_node;

/* A stack. We can see the top and the bottom, and we know its size. */
typedef struct s_stack
{
	t_node	*top;
	t_node	*bottom;
	int		size;
}	t_stack;

/* Codes for the 11 operations, in the order that --bench shows them.  */
/* OP_COUNT is the number of operations. OP_NONE means "no operation". */
typedef enum e_op
{
	OP_SA,
	OP_SB,
	OP_SS,
	OP_PA,
	OP_PB,
	OP_RA,
	OP_RB,
	OP_RR,
	OP_RRA,
	OP_RRB,
	OP_RRR,
	OP_COUNT,
	OP_NONE
}	t_op;

/* Numbers for --bench. mistakes and pairs are counted before any move */
/* (disorder = mistakes / pairs). count[op] says how many times each   */
/* operation was printed.                                              */
typedef struct s_stats
{
	long long	mistakes;
	long long	pairs;
	int			count[OP_COUNT];
}	t_stats;

typedef enum e_strategy
{
	ADAPTIVE,
	SIMPLE,
	MEDIUM,
	COMPLEX
}	t_strategy;

/* All the program data. strategy is the strategy from the flag.   */
/* regime is the complexity class we really use. ops keeps all the */
/* operations until the end (ops_len used, ops_cap reserved).      */
typedef struct s_ps
{
	t_stack		a;
	t_stack		b;
	t_stats		stats;
	t_strategy	strategy;
	t_strategy	regime;
	int			bench;
	t_op		*ops;
	int			ops_len;
	int			ops_cap;
}	t_ps;

/* The 4 places where a block of the quick sort can be. */
typedef enum e_loc
{
	TOP_A,
	BOTTOM_A,
	TOP_B,
	BOTTOM_B
}	t_loc;

/* A block of the quick sort: size elements with ranks [lo, lo + size). */
typedef struct s_chunk
{
	t_loc	loc;
	int		size;
	int		lo;
}	t_chunk;

/* Stack: stack_basic.c, stack_extra.c, stack_checks.c */
void		stack_init(t_stack *stack);
void		stack_push(t_stack *stack, t_node *node);
t_node		*stack_pop(t_stack *stack);
void		stack_send(t_stack *source, t_stack *destination);
void		stack_swap(t_stack *stack);
void		stack_push_bottom(t_stack *stack, t_node *node);
t_node		*stack_pop_bottom(t_stack *stack);
void		stack_rotate(t_stack *stack);
void		stack_reverse_rotate(t_stack *stack);
void		stack_clear(t_stack *stack);
int			stack_is_sorted(t_stack *stack);
int			stack_contains(t_stack *stack, int value);
t_node		*node_new(int value);

/* Push_swap operations: they change the stacks and save the operation */
void		op_sa(t_ps *ps);
void		op_sb(t_ps *ps);
void		op_ss(t_ps *ps);
void		op_pa(t_ps *ps);
void		op_pb(t_ps *ps);
void		op_ra(t_ps *ps);
void		op_rb(t_ps *ps);
void		op_rr(t_ps *ps);
void		op_rra(t_ps *ps);
void		op_rrb(t_ps *ps);
void		op_rrr(t_ps *ps);

/* Parsing: parse_int.c, parse_args.c, split_whitespace.c, ft_*.c */
int			parse_int(const char *text, int *value);
int			parse_arguments(t_stack *a, int argc, char **argv);
char		**split_whitespace(const char *text);
void		free_tokens(char **tokens);
char		**ft_split(const char *s, char c);
char		*ft_substr(const char *s, unsigned int start, size_t len);
size_t		ft_strlen(const char *s);

/* Operation buffer: ops_buffer.c, ops_output.c */
void		record_op(t_ps *ps, t_op op);
void		flush_ops(t_ps *ps);
void		free_all(t_ps *ps);
void		exit_error(t_ps *ps);
const char	*op_name(t_op op);

/* Flags, disorder, choice of strategy and --bench */
void		read_flags(int *argc, char ***argv, t_ps *ps);
void		measure_disorder(t_ps *ps);
void		sort_stack(t_ps *ps);
void		ft_putstr_fd(const char *s, int fd);
void		ft_putnbr_fd(long long n, int fd);
void		print_bench(t_ps *ps);

/* Small cases (up to 5): sort_small.c. Easy shapes: shapes.c */
void		sort_small(t_ps *ps);
void		sort_five(t_ps *ps);
int			sort_shape(t_ps *ps);

/* Simple O(n^2): insert_sort.c, insert_cost.c, lis.c */
void		simple_sort(t_ps *ps);
void		cheapest_insert(t_ps *ps, int *rot_a, int *rot_b);
int			mark_lis(t_ps *ps);

/* Common tools: ranks and the shortest rotation to the top */
void		assign_indices(t_stack *a);
int			forward_is_cheaper(int position, int size);
int			node_position(t_stack *s, t_node *target);
void		bring_to_top(t_ps *ps, t_node *target, char stack);

/* Medium O(n sqrt n): chunk_sort.c, chunk_pull.c */
void		chunk_sort(t_ps *ps);
void		pull_max(t_ps *ps);

/* Complex O(n log n): quick_sort.c, quick_split.c, quick_move.c */
void		quick_sort(t_ps *ps);
void		split_chunk(t_ps *ps, t_chunk *chunk, t_chunk parts[3]);
t_node		*node_at(t_ps *ps, t_loc loc);
void		move_node(t_ps *ps, t_loc from, t_loc to);

#endif
