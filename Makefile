UNAME  		:= ${shell uname}
CXXFLAGS	:= -Wall -Wextra -Werror -std=c++98 -g -fsanitize=address
ifeq (${UNAME}, Darwin)
		CXXFLAGS += -DDARWIN
endif
CXX				= clang++
RM				= rm -rf
SRC				:= main.cpp vector.cpp stack.cpp map.cpp set.cpp
VPATH			= src/
OBJ_DIR		:= obj/
OBJ				:= ${SRC:%.cpp=${OBJ_DIR}%.o}
OBJ_STL		:= ${SRC:%.cpp=${OBJ_DIR}%.stl.o}
INC				:= -Iinc
VISUAL		= src/visualize.cpp

NAME			:= containers_ft
STL				:= containers_stl


##---  Compile FT  ---##
all:					${NAME} stl  ## containers_ft and containers_stl

${NAME}:			${OBJ}
							${CXX} ${CXXFLAGS} ${OBJ} -o $@

${OBJ_DIR}%.o : %.cpp
							@mkdir -p ${OBJ_DIR}
							${CXX} ${CXXFLAGS} ${INC} -c $< -o $@


##---  Compile STL  ---##
stl:					${STL}

${STL}:				${OBJ_STL}
							${CXX} ${CXXFLAGS} -DSTL ${OBJ_STL} -o $@

${OBJ_DIR}%.stl.o : %.cpp
							@mkdir -p ${OBJ_DIR}
							${CXX} ${CXXFLAGS} -DSTL ${INC} -c $< -o $@


##---  Visualizer  ---##

visualizer:
							${CXX} ${CXXFLAGS} ${INC} ${VISUAL} -o $@

visual:				visualizer
							./visualizer


##---  Clean  ---##
clean:
							${RM} ${OBJ} ${OBJ_STL}

fclean:				clean
							${RM} ${NAME} ${STL} site ${NAME}.log ${STL}.log \
								visualizer

re: 					fclean all


##---  Run  ---##
run: 					all
							./${NAME}

run_stl: 			stl
							./${STL}


##---  Test  ---##
test:					## ft vs std, speed, red-black rules, under ASan and UBSan
							tests/run.sh

web:					## the tree playground (web/dist)
							cd web && npm ci && npm run build

docs:					web  ## docs site in site/ (playground at /demo/)
							cd website && npm ci && npm run build
							rm -rf site && cp -r website/out site

docs-serve:		web  ## live-reload docs at http://localhost:3000
							cd website && npm ci && npm run dev

e2e:					docs  ## Playwright on the built site (SITE_URL=... for the live one)
							cd web && npx playwright test

help:					## list targets
							@grep -E '^[a-z0-9_-]+:.*##' Makefile | sed 's/:.*##/\t/' | expand -t 14

diff:					all	# run each binary and save output to files
							./diff.sh

vector:				all
							./diff.sh 10 vector

stack:				all
							./diff.sh 10 stack

map:					all
							./diff.sh 10 map

set:					all
							./diff.sh 10 set


.PHONY : 			all stl visual clean fclean re run run_stl diff vector stack map set test web docs docs-serve e2e help
