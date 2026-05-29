package com.attendance.service.impl;

import com.attendance.entity.Role;
import com.attendance.mapper.RoleMapper;
import com.attendance.service.RoleService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import org.springframework.stereotype.Service;

@Service
public class RoleServiceImpl extends ServiceImpl<RoleMapper, Role> implements RoleService {
}